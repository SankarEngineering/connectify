package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.ChannelMember;
import com.sankar.core.entity.Message;
import com.sankar.core.entity.MessageQueue;
import com.sankar.core.model.enums.MessageQueueStatus;
import com.sankar.core.model.enums.NotificationType;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.MessageQueueJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class MessageQueueProcessor {

    private final MessageQueueJpaRepository messageQueueRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    private static final int BATCH_SIZE = 50;
    private static final int MAX_RETRIES = 3;

    @Scheduled(fixedDelay = 1000) // Process every second
    @Transactional
    public void processMessageQueue() {
        List<MessageQueue> pendingMessages = messageQueueRepository.findTopByStatusOrderByCreatedAtAsc(
                MessageQueueStatus.PENDING, BATCH_SIZE);

        for (MessageQueue queueItem : pendingMessages) {
            try {
                processMessage(queueItem);
            } catch (Exception e) {
                log.error("Failed to process message queue item {}: {}", queueItem.getId(), e.getMessage());
                handleFailure(queueItem, e.getMessage());
            }
        }
    }

    private void processMessage(MessageQueue queueItem) {
        queueItem.markProcessing();
        messageQueueRepository.save(queueItem);

        Message message = queueItem.getMessage();
        Long channelId = message.getChannel().getId();
        Long senderId = message.getSender().getId();

        // 1. Broadcast message to channel subscribers via WebSocket
        broadcastMessage(message);

        // 2. Increment unread count for all channel members except sender
        channelMemberRepository.incrementUnreadCount(channelId, senderId);

        // 3. Create notifications for offline users
        createNotificationsForOfflineUsers(message);

        // Mark as completed
        queueItem.markCompleted();
        messageQueueRepository.save(queueItem);

        log.debug("Processed message queue item {} for message {}", queueItem.getId(), message.getId());
    }

    private void broadcastMessage(Message message) {
        // Convert attachments to response DTOs
        java.util.List<AttachmentResponse> attachments = message.getAttachments().stream()
                .map(a -> {
                    String thumbnailUrl = a.getThumbnailStorageKey() != null
                            ? "/api/attachments/" + a.getId() + "/thumbnail"
                            : null;
                    return new AttachmentResponse(
                            a.getId(),
                            a.getUrl(),
                            thumbnailUrl,
                            a.getFileName(),
                            a.getMimeType(),
                            a.getSizeBytes(),
                            a.isImage(),
                            a.isVideo(),
                            a.isAudio(),
                            a.getUploadedAt()
                    );
                })
                .collect(java.util.stream.Collectors.toList());

        MessageResponse messageResponse = new MessageResponse(
                message.getId(),
                message.getChannel().getId(),
                message.getSender().getId(),
                message.getSender().getDisplayName(),
                message.getSender().getUsername(),
                message.getContent(),
                message.getSentAt(),
                message.getReplyTo() != null ? message.getReplyTo().getId() : null,
                message.getReplyTo() != null ? truncateContent(message.getReplyTo().getContent(), 100) : null,
                message.getStatus(),
                attachments
        );

        // Send to channel topic
        messagingTemplate.convertAndSend(
                "/topic/channel." + message.getChannel().getId(),
                new WebSocketMessage("NEW_MESSAGE", messageResponse)
        );
    }

    private void createNotificationsForOfflineUsers(Message message) {
        List<ChannelMember> members = channelMemberRepository.findByChannelId(message.getChannel().getId());

        for (ChannelMember member : members) {
            // Skip the sender
            if (member.getUser().getId().equals(message.getSender().getId())) {
                continue;
            }

            // Only create notification for offline users
            if (!member.getUser().getIsOnline()) {
                String title = "New message from " + message.getSender().getDisplayName();
                String content = truncateContent(message.getContent(), 100);

                notificationService.createNotification(
                        member.getUser(),
                        NotificationType.MESSAGE,
                        title,
                        content,
                        message.getId(),
                        "MESSAGE"
                );
            }
        }
    }

    private void handleFailure(MessageQueue queueItem, String errorMessage) {
        queueItem.markFailed(errorMessage);
        messageQueueRepository.save(queueItem);

        // Retry if under max retries
        if (queueItem.getRetryCount() < MAX_RETRIES) {
            queueItem.retry();
            messageQueueRepository.save(queueItem);
        }
    }

    private String truncateContent(String content, int maxLength) {
        if (content == null) return null;
        if (content.length() <= maxLength) return content;
        return content.substring(0, maxLength) + "...";
    }

    @Scheduled(fixedDelay = 60000) // Every minute, retry failed messages
    @Transactional
    public void retryFailedMessages() {
        int updated = messageQueueRepository.updateStatusForRetry(
                MessageQueueStatus.FAILED,
                MessageQueueStatus.PENDING,
                MAX_RETRIES
        );
        if (updated > 0) {
            log.info("Retrying {} failed messages", updated);
        }
    }
}

