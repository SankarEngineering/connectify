package com.sankar.core.entity;

import com.sankar.core.model.enums.EmailQueueStatus;
import com.sankar.core.model.enums.EmailType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

@Entity
@Table(name = "email_queue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailQueue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "email_type", nullable = false)
    private EmailType emailType;

    @Column(name = "to_email", nullable = false)
    private String toEmail;

    @Column(nullable = false, length = 500)
    private String subject;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    @Builder.Default
    private EmailQueueStatus status = EmailQueueStatus.PENDING;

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
        this.status = EmailQueueStatus.PROCESSING;
    }

    public void markCompleted() {
        this.status = EmailQueueStatus.COMPLETED;
        this.processedAt = OffsetDateTime.now();
    }

    public void markFailed(String errorMessage) {
        this.status = EmailQueueStatus.FAILED;
        this.errorMessage = errorMessage;
        this.retryCount++;
        // Exponential backoff: 1min, 2min, 4min, etc.
        this.nextRetryAt = OffsetDateTime.now().plusMinutes((long) Math.pow(2, this.retryCount - 1));
    }

    public void retry() {
        this.status = EmailQueueStatus.PENDING;
        this.errorMessage = null;
    }

    public boolean canRetry() {
        return this.retryCount < this.maxRetries;
    }
}

