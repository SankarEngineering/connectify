package com.sankar.core.repository;

import com.sankar.core.entity.FileMetadata;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository for file metadata operations.
 */
@Repository
public interface FileMetadataJpaRepository extends JpaRepository<FileMetadata, Long> {

    /**
     * Find metadata by storage key.
     */
    Optional<FileMetadata> findByStorageKey(String storageKey);

    /**
     * Check if metadata exists for a storage key.
     */
    boolean existsByStorageKey(String storageKey);

    /**
     * Delete metadata by storage key.
     */
    @Modifying
    @Query("DELETE FROM FileMetadata fm WHERE fm.storageKey = :storageKey")
    void deleteByStorageKey(@Param("storageKey") String storageKey);
}

