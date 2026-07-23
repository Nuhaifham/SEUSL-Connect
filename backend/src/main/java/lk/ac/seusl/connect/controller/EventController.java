package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.model.Event;
import lk.ac.seusl.connect.repository.EventRepository;
import lk.ac.seusl.connect.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/events")
@CrossOrigin(origins = "*")
public class EventController {

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<Event>> getAllEvents(@RequestParam(required = false) String campus) {
        if (campus != null && !campus.trim().isEmpty()) {
            return ResponseEntity.ok(eventRepository.findByCampus(campus));
        }
        return ResponseEntity.ok(eventRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<Event> createEvent(@RequestBody Event event) {
        String refId = "REF-EV-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        event.setReferenceId(refId);
        event.setQrCode("SEUSL-CONNECT:EV:" + refId.replace("REF-EV-", "") + ":ACTIVE");
        
        Event saved = eventRepository.save(event);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteEvent(@PathVariable String id) {
        eventRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    /**
     * RSVP / Register student for event.
     */
    @PostMapping("/{eventId}/rsvp")
    public ResponseEntity<?> rsvpEvent(@PathVariable String eventId, @RequestParam String studentId) {
        Optional<Event> eventOpt = eventRepository.findById(eventId);
        if (!eventOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        Event event = eventOpt.get();
        if (event.getRsvps().contains(studentId)) {
            return ResponseEntity.badRequest().body("Already registered for this event.");
        }

        if (event.getRsvps().size() >= event.getCapacity()) {
            return ResponseEntity.badRequest().body("Event is fully booked.");
        }

        // Add user to registration list
        event.getRsvps().add(studentId);
        eventRepository.save(event);

        // Notify registration confirmation and issue ticket QR code
        notificationService.sendNotification(
                studentId,
                "Registration Confirmed! Your pass for '" + event.getTitle() + "' is ready. (Ticket ID: " + event.getReferenceId() + ")",
                "event_rsvp"
        );

        return ResponseEntity.ok(event);
    }

    /**
     * Cancel Event registration RSVP.
     */
    @PostMapping("/{eventId}/rsvp/cancel")
    public ResponseEntity<?> cancelRsvp(@PathVariable String eventId, @RequestParam String studentId) {
        Optional<Event> eventOpt = eventRepository.findById(eventId);
        if (!eventOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        Event event = eventOpt.get();
        if (event.getRsvps().remove(studentId)) {
            eventRepository.save(event);
            return ResponseEntity.ok(event);
        }
        
        return ResponseEntity.badRequest().body("Not registered for this event.");
    }
}
