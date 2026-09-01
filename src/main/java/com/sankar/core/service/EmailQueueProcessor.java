package com.sankar.core.service;


import com.sankar.core.entity.EventQueue;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.repository.EventQueueJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


/**
 * Processes emails from the event queue asynchronously using Resend.
 */
@Service
@Slf4j
public class EmailQueueProcessor extends AbstractEventQueueProcessor {

    @Value("${app.email.from:noreply@example.com}")
    private String fromEmail;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.name:Messaging App}")
    private String appName;

    @Value("${app.email.dev-override:}")
    private String devOverrideEmail;

    @Autowired
    private JavaMailSender javaMailSender;

    private static final int BATCH_SIZE = 10;

    public EmailQueueProcessor(EventQueueJpaRepository eventQueueRepository) {
        super(eventQueueRepository);
    }


    @Scheduled(fixedDelay = 2000) // Process every 2 seconds
    @Transactional
    public void processEmailQueue() {
        processQueue(EventQueueType.EMAIL, BATCH_SIZE, "email", this::processEmail);
    }

    private void processEmail(EventQueue queueItem) {
        String toEmail = queueItem.getPayloadString("toEmail");
        String subject = queueItem.getPayloadString("subject");
        String body = queueItem.getPayloadString("body");

        if (!emailEnabled || javaMailSender == null) {
            // Log the email instead of sending when email is disabled or Resend not configured
            log.info("Email sending disabled. Would send to: {}\nSubject: {}\nBody:\n{}",
                    toEmail, subject, body);
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject(subject);
            message.setText(body);
            javaMailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send email to: {} via Resend", toEmail, e);
            throw new RuntimeException("Resend email failed: " + e.getMessage(), e);
        }
    }


    @Scheduled(fixedDelay = 60000) // Every minute, check for retryable emails
    @Transactional
    public void retryFailedEmails() {
        retryFailedItems(EventQueueType.EMAIL, "emails");
    }


}
