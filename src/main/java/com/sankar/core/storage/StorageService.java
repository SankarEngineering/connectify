package com.sankar.core.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Storage service that manages multiple storage adapter.
 * Uses the configured default adapter for new uploads,
 * but can retrieve from any adapter based on storage type.
 */
@Service
@Slf4j
public class StorageService {

    
    @Autowired
    private StorageAdapter adapter;


    /**
     * Store a file using the default adapter
     */
    public StorageResult store(InputStream inputStream, String fileName, String mimeType, long sizeBytes) {
        String storageKey = adapter.store(inputStream, fileName, mimeType, sizeBytes);
        String url = adapter.getPublicUrl(storageKey);
        return new StorageResult(storageKey, adapter.getStorageType(), url);
    }

    /**
     * Result of a storage operation
     */
    public record StorageResult(String storageKey, String storageType, String url) {}
}

