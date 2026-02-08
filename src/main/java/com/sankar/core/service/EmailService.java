package com.sankar.core.service;

import com.sankar.core.entity.EventQueue;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.repository.EventQueueJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

/**
 * Service for queueing emails (verification codes, password reset, etc.)
 * Emails are processed asynchronously by EventQueueProcessor.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class EmailService {

    private final EventQueueJpaRepository eventQueueRepository;

    @Value("${app.name:Messaging App}")
    private String appName;

    /**
     * Queue email verification code for sending.
     */
    public void sendVerificationCode(String toEmail, String code, String displayName) {
        String subject = appName + " - Verify your email";
        String body = String.format(
                "Hi %s,\n\n" +
                "Welcome to %s! Please use the following code to verify your email address:\n\n" +
                "    %s\n\n" +
                "This code will expire in 15 minutes.\n\n" +
                "If you didn't create an account, you can safely ignore this email.\n\n" +
                "Best regards,\n" +
                "The %s Team",
                displayName, appName, code, appName
        );

        queueEmail("VERIFICATION", toEmail, subject, body);
    }

    /**
     * Queue password reset code for sending.
     */
    public void sendPasswordResetCode(String toEmail, String code, String displayName) {
        String subject = appName + " - Reset your password";
        String body = String.format(
                "Hi %s,\n\n" +
                "We received a request to reset your password. Use the following code to reset it:\n\n" +
                "    %s\n\n" +
                "This code will expire in 15 minutes.\n\n" +
                "If you didn't request a password reset, you can safely ignore this email.\n\n" +
                "Best regards,\n" +
                "The %s Team",
                displayName, code, appName
        );

        queueEmail("PASSWORD_RESET", toEmail, subject, body);
    }

    /**
     * Queue a welcome email for sending.
     */
    public void sendWelcomeEmail(String toEmail, String displayName) {
        String subject = "Welcome to " + appName + "!";
        String body = String.format(
                "Hi %s,\n\n" +
                "Welcome to %s! We're excited to have you on board.\n\n" +
                "You can now start messaging, create workspaces, and collaborate with your team.\n\n" +
                "If you have any questions, feel free to reach out.\n\n" +
                "Best regards,\n" +
                "The %s Team",
                displayName, appName, appName
        );

        queueEmail("WELCOME", toEmail, subject, body);
    }

    /**
     * Queue a notification email for sending.
     */
    public void sendNotificationEmail(String toEmail, String subject, String body) {
        queueEmail("NOTIFICATION", toEmail, subject, body);
    }

    /**
     * Queue an email for async processing.
     */
    private void queueEmail(String emailType, String toEmail, String subject, String body) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("emailType", emailType);
        payload.put("toEmail", toEmail);
        payload.put("subject", subject);
        payload.put("body", body);

        EventQueue queueItem = EventQueue.builder()
                .eventType(EventQueueType.EMAIL)
                .status(EventQueueStatus.PENDING)
                .payload(payload)
                .referenceType("EMAIL")
                .build();

        eventQueueRepository.save(queueItem);
        log.debug("Queued {} email to: {}", emailType, toEmail);
    }
}

