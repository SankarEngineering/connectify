package com.sankar.core.service;

import com.sankar.core.entity.ChannelMember;
import com.sankar.core.entity.EventQueue;
import com.sankar.core.entity.Message;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.model.enums.NotificationType;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.EventQueueJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Slf4j
public class MessageQueueProcessor extends AbstractEventQueueProcessor {
    private final MessageJpaRepository messageRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final NotificationService notificationService;

    private static final int BATCH_SIZE = 50;

    public MessageQueueProcessor(
            EventQueueJpaRepository eventQueueRepository,
            MessageJpaRepository messageRepository,
            ChannelMemberJpaRepository channelMemberRepository,
            NotificationService notificationService
    ) {
        super(eventQueueRepository);
        this.messageRepository = messageRepository;
        this.channelMemberRepository = channelMemberRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelay = 1000) // Process every second
    @Transactional
    public void processMessageQueue() {
        processQueue(EventQueueType.MESSAGE, BATCH_SIZE, "message", this::processMessage);
    }

    private void processMessage(EventQueue queueItem) {
        Long messageId = queueItem.getPayloadLong("messageId");
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found: " + messageId));

        Long channelId = message.getChannel().getId();
        Long senderId = message.getSender().getId();

        // Live NEW_MESSAGE frames are published from ChatService after commit.
        // Skip members who already marked the channel read after this message was sent.
        channelMemberRepository.incrementUnreadCount(channelId, senderId, message.getSentAt());

        createNotificationsForOfflineUsers(message);

        log.debug("Processed message queue item {} for message {}", queueItem.getId(), message.getId());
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

    private String truncateContent(String content, int maxLength) {
        if (content == null) return null;
        if (content.length() <= maxLength) return content;
        return content.substring(0, maxLength) + "...";
    }

    @Scheduled(fixedDelay = 60000) // Every minute, retry failed messages
    @Transactional
    public void retryFailedMessages() {
        retryFailedItems(EventQueueType.MESSAGE, "messages");
    }
}
