package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.model.DocumentMetadata;
import lk.ac.seusl.connect.repository.DocumentMetadataRepository;
import lk.ac.seusl.connect.service.BlobStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins = "*")
public class DocumentController {

    @Autowired
    private BlobStorageService blobStorageService;

    @Autowired
    private DocumentMetadataRepository documentMetadataRepository;

    @Value("${azure.storage.blob.container.booking-requests:seusl-booking-requests}")
    private String pdfContainer;

    @PostMapping("/upload-pdf")
    public ResponseEntity<?> uploadPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam("studentId") String studentId,
            @RequestParam("documentType") String documentType) {
        try {
            String blobUrl = blobStorageService.uploadFile(file, pdfContainer);
            
            DocumentMetadata metadata = new DocumentMetadata();
            metadata.setStudentId(studentId);
            metadata.setDocumentType(documentType);
            metadata.setBlobUrl(blobUrl);
            metadata.setUploadDate(LocalDateTime.now());
            
            DocumentMetadata savedMetadata = documentMetadataRepository.save(metadata);
            
            return ResponseEntity.ok(savedMetadata);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Failed to upload PDF: " + e.getMessage());
        }
    }
}
