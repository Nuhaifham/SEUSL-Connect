package lk.ac.seusl.connect.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "notifications")
public class Notification {
    @Id
    private String id;
    
    private String userId;
    private String message;
    
    // Types: booking_approved, booking_rejected, event_reminder, event_rsvp, food_arrival, id_verification
    private String type;
    
    private LocalDateTime timestamp = LocalDateTime.now();
    private boolean read = false;
}
