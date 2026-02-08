package com.sankar.core.storage;

import java.io.InputStream;

/**
 * Storage adapter interface for file storage operations.
 * Implementations can use local file system, S3, MinIO, etc.
 */
public interface StorageAdapter {

    /**
     * Get the storage type identifier (e.g., "LOCAL", "S3", "MINIO")
     */
    String getStorageType();

    /**
     * Store a file and return the storage key
     * @param inputStream the file content
     * @param fileName original file name
     * @param mimeType MIME type of the file
     * @param sizeBytes size of the file in bytes
     * @return storage key that can be used to retrieve the file
     */
    String store(InputStream inputStream, String fileName, String mimeType, long sizeBytes);

    /**
     * Retrieve a file by its storage key
     * @param storageKey the key returned from store()
     * @return input stream of the file content
     */
    InputStream retrieve(String storageKey);

    /**
     * Delete a file by its storage key
     * @param storageKey the key returned from store()
     * @return true if deleted successfully
     */
    boolean delete(String storageKey);

    /**
     * Get a public URL for the file (if supported)
     * @param storageKey the key returned from store()
     * @return public URL or null if not supported
     */
    String getPublicUrl(String storageKey);

    /**
     * Check if a file exists
     * @param storageKey the key returned from store()
     * @return true if file exists
     */
    boolean exists(String storageKey);
}

