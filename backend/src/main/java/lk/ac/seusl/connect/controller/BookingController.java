package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.model.Booking;
import lk.ac.seusl.connect.model.User;
import lk.ac.seusl.connect.repository.BookingRepository;
import lk.ac.seusl.connect.repository.UserRepository;
import lk.ac.seusl.connect.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
@CrossOrigin(origins = "*")
public class BookingController {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationService notificationService;

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Booking>> getStudentBookings(@PathVariable String studentId) {
        return ResponseEntity.ok(bookingRepository.findByStudentId(studentId));
    }

    @GetMapping("/pending/{role}")
    public ResponseEntity<List<Booking>> getPendingBookings(@PathVariable String role) {
        if ("welfare".equalsIgnoreCase(role)) {
            return ResponseEntity.ok(bookingRepository.findByStatus("PENDING_WELFARE"));
        } else if ("registrar".equalsIgnoreCase(role)) {
            return ResponseEntity.ok(bookingRepository.findByStatus("PENDING_REGISTRAR"));
        }
        return ResponseEntity.badRequest().build();
    }

    @PostMapping
    public ResponseEntity<?> createBooking(@RequestBody Booking booking) {
        Optional<User> studentOpt = userRepository.findById(booking.getStudentId());
        if (!studentOpt.isPresent()) {
            return ResponseEntity.badRequest().body("Student account not found.");
        }

        User student = studentOpt.get();
        // Crucial requirement: Student ID must be verified to book facilities
        if (!"VERIFIED".equals(student.getStudentIdStatus())) {
            return ResponseEntity.status(403).body("Facility booking is locked until Student ID has been verified by Welfare.");
        }

        // Generate unique reference ID and QR Code payload
        String refId = "REF-BK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        booking.setReferenceId(refId);
        booking.setStatus("PENDING_WELFARE");
        booking.setQrCode("SEUSL-CONNECT:BK:" + refId.replace("REF-BK-", "") + ":PENDING");

        Booking saved = bookingRepository.save(booking);

        // Notify Student
        notificationService.sendNotification(
                booking.getStudentId(),
                "Your booking request for '" + booking.getVenue() + "' has been submitted for Welfare Officer approval.",
                "booking_approved"
        );

        return ResponseEntity.ok(saved);
    }

    /**
     * Welfare Officer review recommendation endpoint.
     */
    @PostMapping("/{id}/welfare-review")
    public ResponseEntity<?> welfareReview(@PathVariable String id, @RequestParam boolean approve, @RequestParam String comment) {
        Optional<Booking> bookingOpt = bookingRepository.findById(id);
        if (!bookingOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        Booking booking = bookingOpt.get();
        if (approve) {
            booking.setStatus("PENDING_REGISTRAR");
            booking.setWelfareComment(comment);
            bookingRepository.save(booking);

            notificationService.sendNotification(
                    booking.getStudentId(),
                    "Your booking request for '" + booking.getVenue() + "' has been recommended by the Welfare Officer and is now pending Registrar approval.",
                    "booking_approved"
            );
        } else {
            booking.setStatus("REJECTED");
            booking.setWelfareComment(comment);
            bookingRepository.save(booking);

            notificationService.sendNotification(
                    booking.getStudentId(),
                    "Your booking request for '" + booking.getVenue() + "' was rejected by the Welfare Officer: " + comment,
                    "booking_rejected"
            );
        }

        return ResponseEntity.ok(booking);
    }

    /**
     * Registrar final sign-off endpoint.
     */
    @PostMapping("/{id}/registrar-review")
    public ResponseEntity<?> registrarReview(@PathVariable String id, @RequestParam boolean approve, @RequestParam String comment) {
        Optional<Booking> bookingOpt = bookingRepository.findById(id);
        if (!bookingOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        Booking booking = bookingOpt.get();
        String refSuffix = booking.getReferenceId().replace("REF-BK-", "");
        
        if (approve) {
            booking.setStatus("APPROVED");
            booking.setRegistrarComment(comment);
            
            // Finalize QR Code representation with APPROVED state
            booking.setQrCode("SEUSL-CONNECT:BK:" + refSuffix + ":APPROVED");
            bookingRepository.save(booking);

            notificationService.sendNotification(
                    booking.getStudentId(),
                    "Approved! Your facility booking for '" + booking.getVenue() + "' is ready. Download your pass now.",
                    "booking_approved"
            );
        } else {
            booking.setStatus("REJECTED");
            booking.setRegistrarComment(comment);
            booking.setQrCode("SEUSL-CONNECT:BK:" + refSuffix + ":REJECTED");
            bookingRepository.save(booking);

            notificationService.sendNotification(
                    booking.getStudentId(),
                    "Your booking request for '" + booking.getVenue() + "' was rejected by the Registrar: " + comment,
                    "booking_rejected"
            );
        }

        return ResponseEntity.ok(booking);
    }
}
