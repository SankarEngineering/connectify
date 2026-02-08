package com.sankar.core.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * MinIO storage adapter for S3-compatible object storage.
 * 
 * MinIO is an open-source, S3-compatible object storage server that can be
 * self-hosted. This adapter provides integration with MinIO.
 * 
 * To enable this adapter:
 * 1. Set storage.type=MINIO in application properties
 * 2. Add MinIO dependency to build.gradle:
 *    implementation 'io.minio:minio:8.5.7'
 * 3. Configure MinIO connection properties
 * 
 * Configuration properties:
 * - storage.minio.endpoint: MinIO server URL (e.g., http://localhost:9000)
 * - storage.minio.access-key: MinIO access key
 * - storage.minio.secret-key: MinIO secret key
 * - storage.minio.bucket-name: Bucket name for attachments
 */
@Component
@ConditionalOnProperty(name = "storage.type", havingValue = "MINIO")
@Slf4j
public class MinioStorageAdapter implements StorageAdapter {

    private final String endpoint;
    private final String accessKey;
    private final String secretKey;
    private final String bucketName;
    
    // TODO: Uncomment when MinIO dependency is added
    // private final MinioClient minioClient;

    public MinioStorageAdapter(
            @Value("${storage.minio.endpoint:http://localhost:9000}") String endpoint,
            @Value("${storage.minio.access-key:minioadmin}") String accessKey,
            @Value("${storage.minio.secret-key:minioadmin}") String secretKey,
            @Value("${storage.minio.bucket-name:attachments}") String bucketName) {
        this.endpoint = endpoint;
        this.accessKey = accessKey;
        this.secretKey = secretKey;
        this.bucketName = bucketName;
        
        log.info("MinIO storage adapter initialized - endpoint: {}, bucket: {}", endpoint, bucketName);
        
        // TODO: Initialize MinIO client when dependency is added
        // this.minioClient = MinioClient.builder()
        //         .endpoint(endpoint)
        //         .credentials(accessKey, secretKey)
        //         .build();
        // 
        // // Ensure bucket exists
        // try {
        //     boolean bucketExists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucketName).build());
        //     if (!bucketExists) {
        //         minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
        //         log.info("Created MinIO bucket: {}", bucketName);
        //     }
        // } catch (Exception e) {
        //     log.error("Failed to initialize MinIO bucket", e);
        //     throw new RuntimeException("Failed to initialize MinIO", e);
        // }
    }

    @Override
    public String getStorageType() {
        return "MINIO";
    }

    @Override
    public String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        String dateDir = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String extension = getExtension(fileName);
        String storageKey = dateDir + "/" + UUID.randomUUID().toString() + extension;

        // TODO: Implement when MinIO dependency is added
        // try {
        //     PutObjectArgs args = PutObjectArgs.builder()
        //             .bucket(bucketName)
        //             .object(storageKey)
        //             .stream(inputStream, sizeBytes, -1)
        //             .contentType(mimeType)
        //             .build();
        //     minioClient.putObject(args);
        //     log.info("Stored file in MinIO: {}/{}", bucketName, storageKey);
        //     return storageKey;
        // } catch (Exception e) {
        //     log.error("Failed to store file in MinIO: {}", fileName, e);
        //     throw new RuntimeException("Failed to store file", e);
        // }

        log.warn("MinIO storage not fully implemented - add io.minio:minio dependency");
        throw new UnsupportedOperationException("MinIO storage not fully implemented. Add MinIO dependency.");
    }

    @Override
    public InputStream retrieve(String storageKey) {
        // TODO: Implement when MinIO dependency is added
        // try {
        //     GetObjectArgs args = GetObjectArgs.builder()
        //             .bucket(bucketName)
        //             .object(storageKey)
        //             .build();
        //     return minioClient.getObject(args);
        // } catch (Exception e) {
        //     log.error("Failed to retrieve file from MinIO: {}", storageKey, e);
        //     return null;
        // }

        log.warn("MinIO storage not fully implemented - add io.minio:minio dependency");
        throw new UnsupportedOperationException("MinIO storage not fully implemented. Add MinIO dependency.");
    }

    @Override
    public boolean delete(String storageKey) {
        // TODO: Implement when MinIO dependency is added
        // try {
        //     RemoveObjectArgs args = RemoveObjectArgs.builder()
        //             .bucket(bucketName)
        //             .object(storageKey)
        //             .build();
        //     minioClient.removeObject(args);
        //     log.info("Deleted file from MinIO: {}/{}", bucketName, storageKey);
        //     return true;
        // } catch (Exception e) {
        //     log.error("Failed to delete file from MinIO: {}", storageKey, e);
        //     return false;
        // }

        log.warn("MinIO storage not fully implemented - add io.minio:minio dependency");
        throw new UnsupportedOperationException("MinIO storage not fully implemented. Add MinIO dependency.");
    }

    @Override
    public String getPublicUrl(String storageKey) {
        // MinIO public URL format
        return endpoint + "/" + bucketName + "/" + storageKey;
    }

    @Override
    public boolean exists(String storageKey) {
        // TODO: Implement when MinIO dependency is added
        // try {
        //     StatObjectArgs args = StatObjectArgs.builder()
        //             .bucket(bucketName)
        //             .object(storageKey)
        //             .build();
        //     minioClient.statObject(args);
        //     return true;
        // } catch (ErrorResponseException e) {
        //     if (e.errorResponse().code().equals("NoSuchKey")) {
        //         return false;
        //     }
        //     throw new RuntimeException("Failed to check file existence", e);
        // } catch (Exception e) {
        //     log.error("Failed to check file existence in MinIO: {}", storageKey, e);
        //     return false;
        // }

        log.warn("MinIO storage not fully implemented - add io.minio:minio dependency");
        throw new UnsupportedOperationException("MinIO storage not fully implemented. Add MinIO dependency.");
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}

