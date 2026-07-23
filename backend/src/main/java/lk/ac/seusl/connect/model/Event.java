package lk.ac.seusl.connect.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "events")
public class Event {
    @Id
    private String id;
    
    private String title;
    private String description;
    
    // Azure Blob Storage link to event poster
    private String banner;
    
    private String campus; // Oluvil, Sammanthurai
    private LocalDate date;
    private String timeSlot;
    private String venue;
    private String organizer;
    private int capacity;
    
    // List of student IDs registered for this event
    private List<String> rsvps = new ArrayList<>();
    
    // Unique identifier for event registrations
    private String referenceId;
    
    // Azure Blob Storage link to event pass QR code
    private String qrCode;
}
