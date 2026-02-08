package com.sankar.core.entity;

import com.sankar.core.model.enums.MessageQueueStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

@Entity
@Table(name = "message_queue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MessageQueue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "message_id", nullable = false, unique = true)
    private Message message;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    @Builder.Default
    private MessageQueueStatus status = MessageQueueStatus.PENDING;

    @Column(name = "retry_count", nullable = false)
    @Builder.Default
    private Integer retryCount = 0;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "processed_at")
    private OffsetDateTime processedAt;

    public void markProcessing() {
        this.status = MessageQueueStatus.PROCESSING;
    }

    public void markCompleted() {
        this.status = MessageQueueStatus.COMPLETED;
        this.processedAt = OffsetDateTime.now();
    }

    public void markFailed(String errorMessage) {
        this.status = MessageQueueStatus.FAILED;
        this.errorMessage = errorMessage;
        this.retryCount++;
    }

    public void retry() {
        this.status = MessageQueueStatus.PENDING;
        this.errorMessage = null;
    }
}

