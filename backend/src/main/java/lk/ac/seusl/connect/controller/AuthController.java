package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.model.User;
import lk.ac.seusl.connect.repository.UserRepository;
import lk.ac.seusl.connect.service.BlobStorageService;
import lk.ac.seusl.connect.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.io.IOException;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BlobStorageService blobStorageService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${azure.storage.blob.container.student-ids}")
    private String idContainer;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestParam String email, @RequestParam String password) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent() && passwordEncoder.matches(password, userOpt.get().getPassword())) {
            // In production, generate and return JWT token here
            return ResponseEntity.ok(userOpt.get());
        }
        return ResponseEntity.status(401).body("Invalid email or password");
    }

    @PostMapping("/register")
    public ResponseEntity<User> register(@RequestBody User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        User savedUser = userRepository.save(user);
        return ResponseEntity.ok(savedUser);
    }

    @PutMapping("/profile")
    public ResponseEntity<User> updateProfile(@RequestParam String userId, @RequestBody User profileUpdates) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setName(profileUpdates.getName());
            user.setPhone(profileUpdates.getPhone());
            user.setProfilePic(profileUpdates.getProfilePic());
            if (user.getRole().equals("student")) {
                user.setFaculty(profileUpdates.getFaculty());
                user.setDepartment(profileUpdates.getDepartment());
            }
            userRepository.save(user);
            return ResponseEntity.ok(user);
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Upload Student ID Card photo to Azure Blob Storage and submit for verification.
     */
    @PostMapping("/profile/upload-id")
    public ResponseEntity<?> uploadStudentIdCard(@RequestParam String userId, @RequestParam("file") MultipartFile file) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (!userOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        try {
            // 1. Upload card photo to Azure Blob Storage
            String blobUrl = blobStorageService.uploadFile(file, idContainer);

            // 2. Link to user profile and flag as pending review
            User student = userOpt.get();
            student.setStudentIdCard(blobUrl);
            student.setStudentIdStatus("PENDING");
            userRepository.save(student);

            // 3. Send Notification to user device
            notificationService.sendNotification(
                    userId,
                    "Student ID Card uploaded to Azure Blob Storage. Welfare Office has been notified for verification review.",
                    "id_verification"
            );

            return ResponseEntity.ok(student);
        } catch (IOException e) {
            return ResponseEntity.status(500).body("File upload failed: " + e.getMessage());
        }
    }

    /**
     * Admin/Welfare Officer endpoint to review and update student ID verification status.
     */
    @PostMapping("/verify-id")
    public ResponseEntity<?> verifyStudentId(@RequestParam String studentId, @RequestParam String status) {
        Optional<User> studentOpt = userRepository.findById(studentId);
        if (studentOpt.isPresent() && studentOpt.get().getRole().equals("student")) {
            User student = studentOpt.get();
            student.setStudentIdStatus(status);
            userRepository.save(student);

            // Notify student of verification updates
            notificationService.sendNotification(
                    studentId,
                    "Your Student ID Card verification status has been updated to: " + status,
                    "id_verification"
            );

            return ResponseEntity.ok(student);
        }
        return ResponseEntity.notFound().build();
    }
}
