package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.ChannelMember;
import com.sankar.core.entity.EventQueue;
import com.sankar.core.entity.Message;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.model.enums.NotificationType;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.EventQueueJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class MessageQueueProcessor {

    private final EventQueueJpaRepository eventQueueRepository;
    private final MessageJpaRepository messageRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    private static final int BATCH_SIZE = 50;
    private static final int MAX_RETRIES = 3;

    @Scheduled(fixedDelay = 1000) // Process every second
    @Transactional
    public void processMessageQueue() {
        List<EventQueue> pendingMessages = eventQueueRepository.findByTypeAndStatus(
                EventQueueType.MESSAGE, EventQueueStatus.PENDING, BATCH_SIZE);

        for (EventQueue queueItem : pendingMessages) {
            try {
                processMessage(queueItem);
            } catch (Exception e) {
                log.error("Failed to process message queue item {}: {}", queueItem.getId(), e.getMessage());
                handleFailure(queueItem, e.getMessage());
            }
        }
    }

    private void processMessage(EventQueue queueItem) {
        queueItem.markProcessing();
        eventQueueRepository.save(queueItem);

        Long messageId = queueItem.getPayloadLong("messageId");
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found: " + messageId));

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
        eventQueueRepository.save(queueItem);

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

    private void handleFailure(EventQueue queueItem, String errorMessage) {
        queueItem.markFailed(errorMessage);
        eventQueueRepository.save(queueItem);

        if (queueItem.canRetry()) {
            log.info("Message queue item {} will be retried at {}", queueItem.getId(), queueItem.getNextRetryAt());
        } else {
            log.error("Message queue item {} has exceeded max retries", queueItem.getId());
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
        int updated = eventQueueRepository.markRetryableAsPending(EventQueueType.MESSAGE, OffsetDateTime.now());
        if (updated > 0) {
            log.info("Retrying {} failed messages", updated);
        }
    }
}

