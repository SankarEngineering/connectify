package com.sankar.core.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * Local file system storage adapter.
 * Stores files in a configurable directory with date-based subdirectories.
 */
@Component
@Slf4j
public class LocalStorageAdapter implements StorageAdapter {

    private final Path basePath;
    private final String baseUrl;

    public LocalStorageAdapter(
            @Value("${storage.local.path:./uploads}") String storagePath,
            @Value("${storage.local.base-url:http://localhost:9090/api/attachments}") String baseUrl) {
        this.basePath = Paths.get(storagePath).toAbsolutePath();
        this.baseUrl = baseUrl;
        
        // Create base directory if it doesn't exist
        try {
            Files.createDirectories(basePath);
            log.info("Local storage initialized at: {}", basePath);
        } catch (IOException e) {
            log.error("Failed to create storage directory: {}", basePath, e);
            throw new RuntimeException("Failed to initialize local storage", e);
        }
    }

    @Override
    public String getStorageType() {
        return "LOCAL";
    }

    @Override
    public String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        try {
            // Create date-based subdirectory
            String dateDir = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
            Path targetDir = basePath.resolve(dateDir);
            Files.createDirectories(targetDir);

            // Generate unique file name
            String extension = getExtension(fileName);
            String uniqueFileName = UUID.randomUUID().toString() + extension;
            Path targetPath = targetDir.resolve(uniqueFileName);

            // Copy file
            Files.copy(inputStream, targetPath, StandardCopyOption.REPLACE_EXISTING);

            // Return storage key (relative path from base)
            String storageKey = dateDir + "/" + uniqueFileName;
            log.debug("Stored file: {} -> {}", fileName, storageKey);
            return storageKey;
        } catch (IOException e) {
            log.error("Failed to store file: {}", fileName, e);
            throw new RuntimeException("Failed to store file", e);
        }
    }

    @Override
    public InputStream retrieve(String storageKey) {
        try {
            Path filePath = basePath.resolve(storageKey);
            if (!Files.exists(filePath)) {
                log.warn("File not found: {}", storageKey);
                return null;
            }
            return new FileInputStream(filePath.toFile());
        } catch (FileNotFoundException e) {
            log.error("Failed to retrieve file: {}", storageKey, e);
            return null;
        }
    }

    @Override
    public boolean delete(String storageKey) {
        try {
            Path filePath = basePath.resolve(storageKey);
            boolean deleted = Files.deleteIfExists(filePath);
            if (deleted) {
                log.debug("Deleted file: {}", storageKey);
            }
            return deleted;
        } catch (IOException e) {
            log.error("Failed to delete file: {}", storageKey, e);
            return false;
        }
    }

    @Override
    public String getPublicUrl(String storageKey) {
        return baseUrl + "/" + storageKey;
    }

    @Override
    public boolean exists(String storageKey) {
        Path filePath = basePath.resolve(storageKey);
        return Files.exists(filePath);
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf("."));
    }
}

