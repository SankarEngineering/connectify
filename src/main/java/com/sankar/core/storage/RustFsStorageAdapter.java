package com.sankar.core.storage;

import lombok.extern.slf4j.Slf4j;

import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;

import java.io.InputStream;
import java.net.URI;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
public class RustFsStorageAdapter implements StorageAdapter {

    private final String endpoint;
    private final String publicEndpoint;
    private final String bucketName;

    private final S3Client s3Client;

    public RustFsStorageAdapter(String endpoint, String publicEndpoint, String accessKey, String secretKey, String bucketName) {

        this.endpoint = endpoint;
        this.publicEndpoint = (publicEndpoint == null || publicEndpoint.isBlank()) ? endpoint : publicEndpoint;
        this.bucketName = bucketName;

        this.s3Client = S3Client.builder().endpointOverride(URI.create(endpoint)).region(Region.US_EAST_1).credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey)))
                .forcePathStyle(true).build();

        log.info("RustFS storage adapter initialized - endpoint: {}, bucket: {}", endpoint, bucketName);
        ensureBucketExists();
    }

    /**
     * Creates the bucket if it is missing. RustFS may not be reachable yet when the
     * context starts, so a failure here is logged and retried on first use instead of
     * aborting application startup.
     */
    private void ensureBucketExists() {
        try {
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
            log.info("Created RustFS bucket: {}", bucketName);
        } catch (BucketAlreadyOwnedByYouException | BucketAlreadyExistsException e) {
            log.debug("RustFS bucket already exists: {}", bucketName);
        } catch (Exception e) {
            log.warn("Could not verify RustFS bucket '{}' at {} ({}). Will retry on first upload.",
                    bucketName, endpoint, e.getMessage());
        }
    }

    @Override
    public String getStorageType() {
        return "RUSTFS";
    }

    @Override
    public String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {

        String dateDir = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));

        String extension = getExtension(fileName);

        String storageKey = dateDir + "/" + UUID.randomUUID() + extension;

        try {
            PutObjectRequest request = PutObjectRequest.builder().bucket(bucketName).key(storageKey).contentType(mimeType).contentLength(sizeBytes).build();

            s3Client.putObject(request, RequestBody.fromInputStream(inputStream, sizeBytes));

            log.info("Stored file in RustFS: {}/{}", bucketName, storageKey);

            return storageKey;

        } catch (NoSuchBucketException e) {

            log.warn("RustFS bucket '{}' missing on upload; creating it and retrying", bucketName);
            ensureBucketExists();

            throw new RuntimeException("RustFS bucket was missing, please retry the upload", e);

        } catch (Exception e) {
            log.error("Failed to store file in RustFS: {}", fileName, e);

            throw new RuntimeException("Failed to store file in RustFS", e);
        }
    }

    @Override
    public InputStream retrieve(String storageKey) {

        try {
            GetObjectRequest request = GetObjectRequest.builder().bucket(bucketName).key(storageKey).build();

            ResponseInputStream<GetObjectResponse> response = s3Client.getObject(request);

            log.debug("Retrieved file from RustFS: {}/{}", bucketName, storageKey);

            return response;

        } catch (NoSuchKeyException e) {

            log.warn("File does not exist in RustFS: {}", storageKey);

            return null;

        } catch (Exception e) {

            log.error("Failed to retrieve file from RustFS: {}", storageKey, e);

            throw new RuntimeException("Failed to retrieve file", e);
        }
    }

    @Override
    public boolean delete(String storageKey) {

        try {
            DeleteObjectRequest request = DeleteObjectRequest.builder().bucket(bucketName).key(storageKey).build();

            s3Client.deleteObject(request);

            log.info("Deleted file from RustFS: {}/{}", bucketName, storageKey);

            return true;

        } catch (Exception e) {

            log.error("Failed to delete file from RustFS: {}", storageKey, e);

            return false;
        }
    }

    @Override
    public String getPublicUrl(String storageKey) {

        return publicEndpoint + "/" + bucketName + "/" + storageKey;
    }

    @Override
    public boolean exists(String storageKey) {

        try {

            HeadObjectRequest request = HeadObjectRequest.builder().bucket(bucketName).key(storageKey).build();

            s3Client.headObject(request);

            return true;

        } catch (NoSuchKeyException e) {

            return false;

        } catch (S3Exception e) {

            if (e.statusCode() == 404) {
                return false;
            }

            log.error("Failed to check file existence in RustFS: {}", storageKey, e);

            throw new RuntimeException("Failed to check file existence", e);

        } catch (Exception e) {

            log.error("Failed to check file existence in RustFS: {}", storageKey, e);

            return false;
        }
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}