package com.sankar.core.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Storage service that manages multiple storage adapters.
 * Uses the configured default adapter for new uploads,
 * but can retrieve from any adapter based on storage type.
 */
@Service
@Slf4j
public class StorageService {

    private final Map<String, StorageAdapter> adapters;
    private final StorageAdapter defaultAdapter;

    public StorageService(
            List<StorageAdapter> adapterList,
            @Value("${storage.type:LOCAL}") String defaultStorageType) {
        
        this.adapters = adapterList.stream()
                .collect(Collectors.toMap(StorageAdapter::getStorageType, Function.identity()));
        
        this.defaultAdapter = adapters.get(defaultStorageType);
        if (this.defaultAdapter == null) {
            throw new IllegalStateException("No storage adapter found for type: " + defaultStorageType);
        }
        
        log.info("Storage service initialized with {} adapters, default: {}", 
                adapters.size(), defaultStorageType);
    }

    /**
     * Store a file using the default adapter
     */
    public StorageResult store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        String storageKey = defaultAdapter.store(inputStream, fileName, mimeType, sizeBytes);
        String url = defaultAdapter.getPublicUrl(storageKey);
        return new StorageResult(storageKey, defaultAdapter.getStorageType(), url);
    }

    /**
     * Retrieve a file from the appropriate adapter
     */
    public InputStream retrieve(String storageKey, String storageType) {
        StorageAdapter adapter = adapters.get(storageType);
        if (adapter == null) {
            log.error("No adapter found for storage type: {}", storageType);
            return null;
        }
        return adapter.retrieve(storageKey);
    }

    /**
     * Delete a file from the appropriate adapter
     */
    public boolean delete(String storageKey, String storageType) {
        StorageAdapter adapter = adapters.get(storageType);
        if (adapter == null) {
            log.error("No adapter found for storage type: {}", storageType);
            return false;
        }
        return adapter.delete(storageKey);
    }

    /**
     * Get public URL for a file
     */
    public String getPublicUrl(String storageKey, String storageType) {
        StorageAdapter adapter = adapters.get(storageType);
        if (adapter == null) {
            return null;
        }
        return adapter.getPublicUrl(storageKey);
    }

    /**
     * Result of a storage operation
     */
    public record StorageResult(String storageKey, String storageType, String url) {}
}

