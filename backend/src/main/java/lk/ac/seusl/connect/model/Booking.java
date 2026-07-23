package lk.ac.seusl.connect.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "bookings")
public class Booking {
    @Id
    private String id;
    
    private String venue; // Main Auditorium, Seminar Hall A, Lecture Room 102, Playground
    private String campus; // Oluvil, Sammanthurai
    private LocalDate date;
    private String timeSlot;
    private String purpose;
    private int expectedParticipants;
    
    private String studentId;
    private String studentName;
    
    // Approval stages: PENDING_WELFARE, PENDING_REGISTRAR, APPROVED, REJECTED
    private String status = "PENDING_WELFARE";
    
    private String welfareComment;
    private String registrarComment;
    
    // Unique identifier for secure check-ins
    private String referenceId;
    
    // Azure Blob Storage link to generated QR Code image (pre-rendered or dynamically rendered)
    private String qrCode;

    // Azure Blob Storage link to the PDF request letter uploaded by the student
    private String requestLetterUrl;
}
