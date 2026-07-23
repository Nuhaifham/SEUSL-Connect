package lk.ac.seusl.connect.service;

import com.azure.storage.blob.BlobContainerClient;
import com.azure.storage.blob.BlobServiceClient;
import com.azure.storage.blob.BlobServiceClientBuilder;
import com.azure.storage.blob.specialized.BlockBlobClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.util.UUID;

@Service
public class BlobStorageService {

    @Value("${azure.storage.connection-string}")
    private String connectionString;

    private BlobServiceClient blobServiceClient;

    @PostConstruct
    public void init() {
        // Build Azure Blob Storage Client connection
        if (connectionString != null && !connectionString.contains("mockKey")) {
            this.blobServiceClient = new BlobServiceClientBuilder()
                    .connectionString(connectionString)
                    .buildClient();
        }
    }

    /**
     * Uploads a file to Azure Blob Storage and returns its secure URL.
     *
     * @param file          The uploaded file payload
     * @param containerName Target Azure storage container (e.g. seusl-student-ids)
     * @return Full URL of the stored asset, or a mock URL if connection is local/mocked
     */
    public String uploadFile(MultipartFile file, String containerName) throws IOException {
        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename != null ? originalFilename.substring(originalFilename.lastIndexOf(".")) : ".jpg";
        String blobName = UUID.randomUUID().toString() + extension;

        if (blobServiceClient == null) {
            // Simulated local/fallback mode when Azure Connection string isn't populated
            return "https://seuslstore.blob.core.windows.net/" + containerName + "/" + blobName + "?mock=true";
        }

        // Get container client and create if not exists
        BlobContainerClient containerClient = blobServiceClient.getBlobContainerClient(containerName);
        if (!containerClient.exists()) {
            containerClient.create();
        }

        // Get block blob client and upload stream (Wrapped in BufferedInputStream for Azure SDK retry support)
        BlockBlobClient blobClient = containerClient.getBlobClient(blobName).getBlockBlobClient();
        blobClient.upload(new java.io.BufferedInputStream(file.getInputStream()), file.getSize(), true);

        // Return public blob URL
        return blobClient.getBlobUrl();
    }
}
