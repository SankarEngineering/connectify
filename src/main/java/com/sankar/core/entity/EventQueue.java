package com.sankar.core.entity;

import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "event_queue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventQueue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "event_type", nullable = false)
    private EventQueueType eventType;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    @Builder.Default
    private EventQueueStatus status = EventQueueStatus.PENDING;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> payload;

    @Column(name = "reference_id")
    private Long referenceId;

    @Column(name = "reference_type", length = 50)
    private String referenceType;

    @Column(name = "retry_count", nullable = false)
    @Builder.Default
    private Integer retryCount = 0;

    @Column(name = "max_retries", nullable = false)
    @Builder.Default
    private Integer maxRetries = 3;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "processed_at")
    private OffsetDateTime processedAt;

    @Column(name = "next_retry_at")
    private OffsetDateTime nextRetryAt;

    public void markProcessing() {
        this.status = EventQueueStatus.PROCESSING;
    }

    public void markCompleted() {
        this.status = EventQueueStatus.COMPLETED;
        this.processedAt = OffsetDateTime.now();
    }

    public void markFailed(String errorMessage) {
        this.status = EventQueueStatus.FAILED;
        this.errorMessage = errorMessage;
        this.retryCount++;
        // Exponential backoff: 1min, 2min, 4min, etc.
        this.nextRetryAt = OffsetDateTime.now().plusMinutes((long) Math.pow(2, this.retryCount - 1));
    }

    public void retry() {
        this.status = EventQueueStatus.PENDING;
        this.errorMessage = null;
    }

    public boolean canRetry() {
        return this.retryCount < this.maxRetries;
    }

    // Helper methods to get typed payload values
    public String getPayloadString(String key) {
        Object value = payload.get(key);
        return value != null ? value.toString() : null;
    }

    public Long getPayloadLong(String key) {
        Object value = payload.get(key);
        if (value == null) return null;
        if (value instanceof Number) return ((Number) value).longValue();
        return Long.parseLong(value.toString());
    }
}

