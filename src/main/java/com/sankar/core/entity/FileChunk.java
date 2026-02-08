package com.sankar.core.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;

/**
 * Entity representing a chunk of a file stored in PostgreSQL.
 * Large files are split into multiple chunks for efficient storage and retrieval.
 */
@Entity
@Table(name = "file_chunks", indexes = {
        @Index(name = "idx_file_chunks_storage_key", columnList = "storage_key")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FileChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "storage_key", nullable = false, length = 500)
    private String storageKey;

    @Column(name = "chunk_index", nullable = false)
    private Integer chunkIndex;

    @Column(name = "chunk_data", nullable = false, columnDefinition = "BYTEA")
    private byte[] chunkData;

    @Column(name = "chunk_size", nullable = false)
    private Integer chunkSize;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}

