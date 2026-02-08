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
 * AWS S3 storage adapter for cloud object storage.
 *
 * To enable this adapter:
 * 1. Set storage.type=S3 in application properties
 * 2. Add AWS SDK dependency to build.gradle:
 *    implementation 'software.amazon.awssdk:s3:2.25.0'
 * 3. Configure AWS credentials (via environment, IAM role, or properties)
 *
 * Configuration properties:
 * - storage.s3.bucket-name: S3 bucket name
 * - storage.s3.region: AWS region (e.g., us-east-1)
 * - storage.s3.endpoint: Custom endpoint (optional, for S3-compatible services)
 * - storage.s3.access-key: AWS access key (optional if using IAM roles)
 * - storage.s3.secret-key: AWS secret key (optional if using IAM roles)
 */
@Component
@ConditionalOnProperty(name = "storage.type", havingValue = "S3")
@Slf4j
public class S3StorageAdapter implements StorageAdapter {

    private final String bucketName;
    private final String region;
    private final String endpoint;
    private final String accessKey;
    private final String secretKey;

    // TODO: Uncomment when AWS SDK dependency is added
    // private final S3Client s3Client;

    public S3StorageAdapter(
            @Value("${storage.s3.bucket-name:attachments}") String bucketName,
            @Value("${storage.s3.region:us-east-1}") String region,
            @Value("${storage.s3.endpoint:}") String endpoint,
            @Value("${storage.s3.access-key:}") String accessKey,
            @Value("${storage.s3.secret-key:}") String secretKey) {
        this.bucketName = bucketName;
        this.region = region;
        this.endpoint = endpoint;
        this.accessKey = accessKey;
        this.secretKey = secretKey;

        log.info("S3 storage adapter initialized - bucket: {}, region: {}, endpoint: {}",
                bucketName, region, endpoint.isEmpty() ? "AWS" : endpoint);

        // TODO: Initialize S3 client when AWS SDK dependency is added
        // S3ClientBuilder builder = S3Client.builder()
        //         .region(Region.of(region));
        //
        // // Use custom credentials if provided
        // if (!accessKey.isEmpty() && !secretKey.isEmpty()) {
        //     builder.credentialsProvider(StaticCredentialsProvider.create(
        //             AwsBasicCredentials.create(accessKey, secretKey)));
        // }
        //
        // // Use custom endpoint if provided (for S3-compatible services)
        // if (!endpoint.isEmpty()) {
        //     builder.endpointOverride(URI.create(endpoint));
        // }
        //
        // this.s3Client = builder.build();
        //
        // // Ensure bucket exists
        // try {
        //     s3Client.headBucket(HeadBucketRequest.builder().bucket(bucketName).build());
        // } catch (NoSuchBucketException e) {
        //     s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
        //     log.info("Created S3 bucket: {}", bucketName);
        // }
    }

    @Override
    public String getStorageType() {
        return "S3";
    }

    @Override
    public String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        String dateDir = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String extension = getExtension(fileName);
        String storageKey = dateDir + "/" + UUID.randomUUID().toString() + extension;

        // TODO: Implement when AWS SDK dependency is added
        // try {
        //     PutObjectRequest request = PutObjectRequest.builder()
        //             .bucket(bucketName)
        //             .key(storageKey)
        //             .contentType(mimeType)
        //             .contentLength(sizeBytes)
        //             .build();
        //     s3Client.putObject(request, RequestBody.fromInputStream(inputStream, sizeBytes));
        //     log.info("Stored file in S3: {}/{}", bucketName, storageKey);
        //     return storageKey;
        // } catch (Exception e) {
        //     log.error("Failed to store file in S3: {}", fileName, e);
        //     throw new RuntimeException("Failed to store file", e);
        // }

        log.warn("S3 storage not fully implemented - add software.amazon.awssdk:s3 dependency");
        throw new UnsupportedOperationException("S3 storage not fully implemented. Add AWS SDK dependency.");
    }

    @Override
    public InputStream retrieve(String storageKey) {
        // TODO: Implement when AWS SDK dependency is added
        // try {
        //     GetObjectRequest request = GetObjectRequest.builder()
        //             .bucket(bucketName)
        //             .key(storageKey)
        //             .build();
        //     return s3Client.getObject(request);
        // } catch (NoSuchKeyException e) {
        //     log.warn("File not found in S3: {}/{}", bucketName, storageKey);
        //     return null;
        // } catch (Exception e) {
        //     log.error("Failed to retrieve file from S3: {}", storageKey, e);
        //     return null;
        // }

        log.warn("S3 storage not fully implemented - add software.amazon.awssdk:s3 dependency");
        throw new UnsupportedOperationException("S3 storage not fully implemented. Add AWS SDK dependency.");
    }

    @Override
    public boolean delete(String storageKey) {
        // TODO: Implement when AWS SDK dependency is added
        // try {
        //     DeleteObjectRequest request = DeleteObjectRequest.builder()
        //             .bucket(bucketName)
        //             .key(storageKey)
        //             .build();
        //     s3Client.deleteObject(request);
        //     log.info("Deleted file from S3: {}/{}", bucketName, storageKey);
        //     return true;
        // } catch (Exception e) {
        //     log.error("Failed to delete file from S3: {}", storageKey, e);
        //     return false;
        // }

        log.warn("S3 storage not fully implemented - add software.amazon.awssdk:s3 dependency");
        throw new UnsupportedOperationException("S3 storage not fully implemented. Add AWS SDK dependency.");
    }

    @Override
    public String getPublicUrl(String storageKey) {
        if (!endpoint.isEmpty()) {
            // Custom endpoint (S3-compatible services)
            return endpoint + "/" + bucketName + "/" + storageKey;
        }
        // AWS S3 standard URL
        return "https://" + bucketName + ".s3." + region + ".amazonaws.com/" + storageKey;
    }

    @Override
    public boolean exists(String storageKey) {
        // TODO: Implement when AWS SDK dependency is added
        // try {
        //     HeadObjectRequest request = HeadObjectRequest.builder()
        //             .bucket(bucketName)
        //             .key(storageKey)
        //             .build();
        //     s3Client.headObject(request);
        //     return true;
        // } catch (NoSuchKeyException e) {
        //     return false;
        // } catch (Exception e) {
        //     log.error("Failed to check file existence in S3: {}", storageKey, e);
        //     return false;
        // }

        log.warn("S3 storage not fully implemented - add software.amazon.awssdk:s3 dependency");
        throw new UnsupportedOperationException("S3 storage not fully implemented. Add AWS SDK dependency.");
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}

