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
@Document(collection = "document_metadata")
public class DocumentMetadata {
    @Id
    private String id;
    private String studentId;
    private String documentType; // e.g. "VENUE_BOOKING", "REQUEST_LETTER"
    private String blobUrl;
    private LocalDateTime uploadDate;
}
