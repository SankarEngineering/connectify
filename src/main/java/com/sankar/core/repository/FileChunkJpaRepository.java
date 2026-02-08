package com.sankar.core.repository;

import com.sankar.core.entity.FileChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for file chunk operations.
 */
@Repository
public interface FileChunkJpaRepository extends JpaRepository<FileChunk, Long> {

    /**
     * Find all chunks for a storage key, ordered by chunk index.
     */
    List<FileChunk> findByStorageKeyOrderByChunkIndexAsc(String storageKey);

    /**
     * Find a specific chunk by storage key and index.
     */
    FileChunk findByStorageKeyAndChunkIndex(String storageKey, Integer chunkIndex);

    /**
     * Delete all chunks for a storage key.
     */
    @Modifying
    @Query("DELETE FROM FileChunk fc WHERE fc.storageKey = :storageKey")
    void deleteByStorageKey(@Param("storageKey") String storageKey);

    /**
     * Check if any chunks exist for a storage key.
     */
    boolean existsByStorageKey(String storageKey);

    /**
     * Count chunks for a storage key.
     */
    long countByStorageKey(String storageKey);
}

