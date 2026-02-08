package com.sankar.core.service;

import com.resend.Resend;
import com.resend.core.exception.ResendException;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import com.sankar.core.entity.EventQueue;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.repository.EventQueueJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Processes emails from the event queue asynchronously using Resend.
 */
@Service
@Slf4j
public class EmailQueueProcessor {

    private final EventQueueJpaRepository eventQueueRepository;
    private final Resend resend;

    @Value("${app.email.from:noreply@example.com}")
    private String fromEmail;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.name:Messaging App}")
    private String appName;

    @Value("${app.email.dev-override:}")
    private String devOverrideEmail;

    private static final int BATCH_SIZE = 10;

    public EmailQueueProcessor(
            EventQueueJpaRepository eventQueueRepository,
            @Value("${resend.api-key:}") String resendApiKey) {
        this.eventQueueRepository = eventQueueRepository;
        this.resend = resendApiKey != null && !resendApiKey.isEmpty()
                ? new Resend(resendApiKey)
                : null;

        if (this.resend != null) {
            log.info("Resend email client initialized");
        } else {
            log.warn("Resend API key not configured - emails will be logged only");
        }
    }

    @Scheduled(fixedDelay = 2000) // Process every 2 seconds
    @Transactional
    public void processEmailQueue() {
        List<EventQueue> pendingEmails = eventQueueRepository.findByTypeAndStatus(
                EventQueueType.EMAIL, EventQueueStatus.PENDING, BATCH_SIZE);

        for (EventQueue queueItem : pendingEmails) {
            try {
                processEmail(queueItem);
            } catch (Exception e) {
                log.error("Failed to process email queue item {}: {}", queueItem.getId(), e.getMessage());
                handleFailure(queueItem, e.getMessage());
            }
        }
    }

    private void processEmail(EventQueue queueItem) {
        queueItem.markProcessing();
        eventQueueRepository.save(queueItem);

        String toEmail = queueItem.getPayloadString("toEmail");
        String subject = queueItem.getPayloadString("subject");
        String body = queueItem.getPayloadString("body");

        if (!emailEnabled || resend == null) {
            // Log the email instead of sending when email is disabled or Resend not configured
            log.info("Email sending disabled. Would send to: {}\nSubject: {}\nBody:\n{}",
                    toEmail, subject, body);
            queueItem.markCompleted();
            eventQueueRepository.save(queueItem);
            return;
        }

        try {
            // Use dev override email if configured
            String recipientEmail = (devOverrideEmail != null && !devOverrideEmail.isEmpty())
                    ? devOverrideEmail
                    : toEmail;

            if (!recipientEmail.equals(toEmail)) {
                log.info("Dev mode: Overriding recipient from {} to {}", toEmail, recipientEmail);
            }

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(appName + " <" + fromEmail + ">")
                    .to(recipientEmail)
                    .subject(subject)
                    .text(body)
                    .build();

            CreateEmailResponse response = resend.emails().send(params);
            log.info("Email sent successfully to: {} (queue item {}, resend id: {})",
                    recipientEmail, queueItem.getId(), response.getId());

            queueItem.markCompleted();
            eventQueueRepository.save(queueItem);
        } catch (ResendException e) {
            log.error("Failed to send email to: {} via Resend", toEmail, e);
            throw new RuntimeException("Resend email failed: " + e.getMessage(), e);
        }
    }

    private void handleFailure(EventQueue queueItem, String errorMessage) {
        queueItem.markFailed(errorMessage);
        eventQueueRepository.save(queueItem);

        if (queueItem.canRetry()) {
            log.info("Email queue item {} will be retried at {}", queueItem.getId(), queueItem.getNextRetryAt());
        } else {
            log.error("Email queue item {} has exceeded max retries", queueItem.getId());
        }
    }

    @Scheduled(fixedDelay = 60000) // Every minute, check for retryable emails
    @Transactional
    public void retryFailedEmails() {
        int updated = eventQueueRepository.markRetryableAsPending(EventQueueType.EMAIL, OffsetDateTime.now());
        if (updated > 0) {
            log.info("Marked {} failed emails for retry", updated);
        }
    }

    @Scheduled(cron = "0 0 3 * * ?") // Every day at 3 AM, clean up old completed events
    @Transactional
    public void cleanupOldEvents() {
        // Delete completed events older than 7 days
        OffsetDateTime cutoff = OffsetDateTime.now().minusDays(7);
        int deleted = eventQueueRepository.deleteCompletedBefore(cutoff);
        if (deleted > 0) {
            log.info("Cleaned up {} old completed event queue items", deleted);
        }
    }
}

