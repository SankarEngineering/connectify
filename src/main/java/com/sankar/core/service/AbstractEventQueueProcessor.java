package com.sankar.core.service;

import com.sankar.core.config.RlsContext;
import com.sankar.core.entity.EventQueue;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.repository.EventQueueJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Slf4j
public abstract class AbstractEventQueueProcessor {

    protected final EventQueueJpaRepository eventQueueRepository;

    protected AbstractEventQueueProcessor(EventQueueJpaRepository eventQueueRepository) {
        this.eventQueueRepository = eventQueueRepository;
    }

    protected void processQueue(EventQueueType eventType, int batchSize, String queueName, QueueItemHandler handler) {
        RlsContext.runAsSystem();
        try {
            List<EventQueue> pendingItems = eventQueueRepository.findByTypeAndStatus(
                    eventType, EventQueueStatus.PENDING, batchSize);

            for (EventQueue queueItem : pendingItems) {
                try {
                    queueItem.markProcessing();
                    eventQueueRepository.save(queueItem);

                    handler.handle(queueItem);

                    queueItem.markCompleted();
                    eventQueueRepository.save(queueItem);
                } catch (Exception e) {
                    log.error("Failed to process {} queue item {}: {}", queueName, queueItem.getId(), e.getMessage());
                    handleFailure(queueItem, queueName, e.getMessage());
                }
            }
        } finally {
            RlsContext.clear();
        }
    }

    protected void retryFailedItems(EventQueueType eventType, String queueName) {
        int updated = eventQueueRepository.markRetryableAsPending(eventType, OffsetDateTime.now());
        if (updated > 0) {
            log.info("Marked {} failed {} for retry", updated, queueName);
        }
    }

    private void handleFailure(EventQueue queueItem, String queueName, String errorMessage) {
        queueItem.markFailed(errorMessage);
        eventQueueRepository.save(queueItem);

        if (queueItem.canRetry()) {
            log.info("{} queue item {} will be retried at {}", queueName, queueItem.getId(), queueItem.getNextRetryAt());
        } else {
            log.error("{} queue item {} has exceeded max retries", queueName, queueItem.getId());
        }
    }

    @FunctionalInterface
    protected interface QueueItemHandler {
        void handle(EventQueue queueItem);
    }


    @Scheduled(cron = "0 0 3 * * ?") // Every day at 3 AM, clean up old completed events
    @Transactional
    public void cleanupOldEvents() {
        RlsContext.runAsSystem();
        try {
            OffsetDateTime cutoff = OffsetDateTime.now().minusDays(7);
            int deleted = eventQueueRepository.deleteCompletedBefore(cutoff);
            if (deleted > 0) {
                log.info("Cleaned up {} old completed event queue items", deleted);
            }
        } finally {
            RlsContext.clear();
        }
    }
}
