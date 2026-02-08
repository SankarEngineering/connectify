package com.sankar.core.storage;

import com.sankar.core.entity.FileChunk;
import com.sankar.core.entity.FileMetadata;
import com.sankar.core.repository.FileChunkJpaRepository;
import com.sankar.core.repository.FileMetadataJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

/**
 * PostgreSQL storage adapter that stores files as binary chunks in the database.
 * Files are split into chunks (default 1MB) for efficient storage and retrieval.
 * 
 * Advantages:
 * - No external storage dependencies
 * - Transactional consistency with other data
 * - Easy backup with database backups
 * 
 * Disadvantages:
 * - Increases database size
 * - May be slower than file system for very large files
 * 
 * To enable: set storage.type=POSTGRES in application properties
 */
@Component
@ConditionalOnProperty(name = "storage.type", havingValue = "POSTGRES", matchIfMissing = false)
@Slf4j
public class PostgresStorageAdapter implements StorageAdapter {

    private final FileChunkJpaRepository chunkRepository;
    private final FileMetadataJpaRepository metadataRepository;
    private final int chunkSize;
    private final String baseUrl;

    public PostgresStorageAdapter(
            FileChunkJpaRepository chunkRepository,
            FileMetadataJpaRepository metadataRepository,
            @Value("${storage.postgres.chunk-size:1048576}") int chunkSize,
            @Value("${storage.postgres.base-url:http://localhost:9090/api/attachments}") String baseUrl) {
        this.chunkRepository = chunkRepository;
        this.metadataRepository = metadataRepository;
        this.chunkSize = chunkSize;
        this.baseUrl = baseUrl;
        
        log.info("PostgreSQL storage adapter initialized with chunk size: {} bytes", chunkSize);
    }

    @Override
    public String getStorageType() {
        return "POSTGRES";
    }

    @Override
    @Transactional
    public String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        try {
            // Generate unique storage key
            String dateDir = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
            String extension = getExtension(fileName);
            String storageKey = "pg/" + dateDir + "/" + UUID.randomUUID().toString() + extension;

            // Read and store chunks
            byte[] buffer = new byte[chunkSize];
            int bytesRead;
            int chunkIndex = 0;
            long totalBytes = 0;

            while ((bytesRead = inputStream.read(buffer)) != -1) {
                byte[] chunkData = bytesRead == chunkSize ? buffer.clone() : java.util.Arrays.copyOf(buffer, bytesRead);
                
                FileChunk chunk = FileChunk.builder()
                        .storageKey(storageKey)
                        .chunkIndex(chunkIndex)
                        .chunkData(chunkData)
                        .chunkSize(bytesRead)
                        .build();
                
                chunkRepository.save(chunk);
                chunkIndex++;
                totalBytes += bytesRead;
            }

            // Store metadata
            FileMetadata metadata = FileMetadata.builder()
                    .storageKey(storageKey)
                    .fileName(fileName)
                    .mimeType(mimeType)
                    .totalSize(totalBytes)
                    .totalChunks(chunkIndex)
                    .chunkSize(chunkSize)
                    .build();
            
            metadataRepository.save(metadata);

            log.info("Stored file in PostgreSQL: {} ({} bytes, {} chunks)", storageKey, totalBytes, chunkIndex);
            return storageKey;

        } catch (IOException e) {
            log.error("Failed to store file in PostgreSQL: {}", fileName, e);
            throw new RuntimeException("Failed to store file", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public InputStream retrieve(String storageKey) {
        List<FileChunk> chunks = chunkRepository.findByStorageKeyOrderByChunkIndexAsc(storageKey);
        
        if (chunks.isEmpty()) {
            log.warn("No chunks found for storage key: {}", storageKey);
            return null;
        }

        // Combine all chunks into a single byte array
        int totalSize = chunks.stream().mapToInt(FileChunk::getChunkSize).sum();
        byte[] fileData = new byte[totalSize];
        int offset = 0;
        
        for (FileChunk chunk : chunks) {
            System.arraycopy(chunk.getChunkData(), 0, fileData, offset, chunk.getChunkSize());
            offset += chunk.getChunkSize();
        }

        log.debug("Retrieved file from PostgreSQL: {} ({} bytes, {} chunks)", storageKey, totalSize, chunks.size());
        return new ByteArrayInputStream(fileData);
    }

    @Override
    @Transactional
    public boolean delete(String storageKey) {
        try {
            chunkRepository.deleteByStorageKey(storageKey);
            metadataRepository.deleteByStorageKey(storageKey);
            log.info("Deleted file from PostgreSQL: {}", storageKey);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete file from PostgreSQL: {}", storageKey, e);
            return false;
        }
    }

    @Override
    public String getPublicUrl(String storageKey) {
        return baseUrl + "/" + storageKey;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean exists(String storageKey) {
        return metadataRepository.existsByStorageKey(storageKey);
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}

