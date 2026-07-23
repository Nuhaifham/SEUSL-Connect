package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.service.BlobStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/files")
public class FileController {

    @Autowired
    private BlobStorageService blobStorageService;

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file,
                                        @RequestParam(value = "container", defaultValue = "seusl-files") String container) {
        try {
            String blobUrl = blobStorageService.uploadFile(file, container);
            Map<String, String> response = new HashMap<>();
            response.put("url", blobUrl);
            response.put("message", "File uploaded successfully to Azure Blob Storage.");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("Error uploading file: " + e.getMessage());
        }
    }
}
