package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs;
import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.*;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import com.sankar.core.model.enums.MessageStatus;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final ChannelJpaRepository channelRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final MessageJpaRepository messageRepository;
    private final EventQueueJpaRepository eventQueueRepository;
    private final MessageReadReceiptJpaRepository messageReadReceiptRepository;
    private final UserJpaRepository userRepository;
    private final WorkspaceMemberJpaRepository workspaceMemberRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public MessageResponse sendMessage(Long userId, SendMessageRequest request) {
        User sender = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        // Check for idempotent key - return existing message if found
        if (request.idempotentKey() != null && !request.idempotentKey().isBlank()) {
            var existingMessage = messageRepository.findBySenderIdAndIdempotentKey(userId, request.idempotentKey());
            if (existingMessage.isPresent()) {
                return toMessageResponse(existingMessage.get());
            }
        }

        Channel channel = channelRepository.findById(request.channelId())
                .orElseThrow(() -> new CommonException(ErrorCode.CHANNEL_NOT_FOUND));

        ensureCanPost(channel, sender);

        Message replyTo = null;
        if (request.replyToId() != null) {
            replyTo = messageRepository.findById(request.replyToId()).orElse(null);
        }

        Message message = Message.builder()
                .channel(channel)
                .sender(sender)
                .content(request.content())
                .replyTo(replyTo)
                .idempotentKey(request.idempotentKey())
                .build();

        message = messageRepository.save(message);

        // Update channel's last message time
        channel.updateLastMessageAt();
        channelRepository.save(channel);

        // Add to event queue for async processing (notifications, etc.)
        Map<String, Object> payload = new HashMap<>();
        payload.put("messageId", message.getId());

        EventQueue queueItem = EventQueue.builder()
                .eventType(EventQueueType.MESSAGE)
                .status(EventQueueStatus.PENDING)
                .payload(payload)
                .referenceId(message.getId())
                .referenceType("MESSAGE")
                .build();
        eventQueueRepository.save(queueItem);

        MessageResponse response = toMessageResponse(message);
        publishNewMessage(response);
        return response;
    }

    /**
     * Live delivery goes out after the message row commits. The event queue still
     * handles unread counts and offline notifications, which must not sit on this path.
     */
    private void publishNewMessage(MessageResponse response) {
        String destination = "/topic/channel." + response.channelId();
        WebSocketMessage frame = new WebSocketMessage("NEW_MESSAGE", response);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    messagingTemplate.convertAndSend(destination, frame);
                }
            });
            return;
        }
        messagingTemplate.convertAndSend(destination, frame);
    }

    @Transactional
    public MessageListResponse getMessages(Long userId, Long channelId, int page, int size) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new CommonException(ErrorCode.CHANNEL_NOT_FOUND));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));
        ensureCanPost(channel, user);

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        Page<Message> messagePage = messageRepository.findByChannelIdOrderBySentAtDesc(
                channelId, PageRequest.of(safePage, safeSize));

        List<MessageResponse> messages = messagePage.getContent().stream()
                .map(this::toMessageResponse)
                .collect(Collectors.toList());

        // Reverse to get chronological order
        java.util.Collections.reverse(messages);

        return new MessageListResponse(messages, messagePage.hasNext());
    }

    @Transactional(readOnly = true)
    public List<ChannelResponse> getRecentChats(Long userId, Long workspaceId) {
        // Verify user is a member of the workspace
        workspaceMemberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED));

        List<Channel> channels = channelRepository.findRecentChannelsByMemberIdAndWorkspaceId(userId, workspaceId);

        return channels.stream()
                .map(channel -> toChannelResponse(channel, userId))
                .collect(Collectors.toList());
    }

    @Transactional
    public ChannelResponse getOrCreateDM(Long userId, CreateDMRequest request) {
        if (userId.equals(request.otherUserId())) {
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }
        // Verify both users are members of the workspace
        workspaceMemberRepository.findByWorkspaceIdAndUserId(request.workspaceId(), userId)
                .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED));
        workspaceMemberRepository.findByWorkspaceIdAndUserId(request.workspaceId(), request.otherUserId())
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        // Check if DM already exists
        var existingDM = channelRepository.findDMChannelBetweenUsers(
                request.workspaceId(), userId, request.otherUserId());

        if (existingDM.isPresent()) {
            return toChannelResponse(existingDM.get(), userId);
        }

        // Create new DM channel
        User currentUser = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));
        User otherUser = userRepository.findById(request.otherUserId())
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        var workspace = workspaceMemberRepository.findByWorkspaceIdAndUserId(request.workspaceId(), userId)
                .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED))
                .getWorkspace();

        String dmName = "dm-" + Math.min(userId, request.otherUserId()) + "-" + Math.max(userId, request.otherUserId());

        Channel dmChannel = Channel.builder()
                .workspace(workspace)
                .name(dmName)
                .type(ChannelType.DM)
                .isPrivate(true)
                .createdBy(currentUser)
                .build();

        dmChannel = channelRepository.save(dmChannel);

        // Add both users as members
        createChannelMember(dmChannel, currentUser);
        createChannelMember(dmChannel, otherUser);

        return toChannelResponse(dmChannel, userId);
    }

    private void createChannelMember(Channel channel, User user) {
        ChannelMember member = ChannelMember.builder()
                .channel(channel)
                .user(user)
                .role(WorkspaceRole.MEMBER)
                .build();
        channelMemberRepository.save(member);
    }

    @Transactional(readOnly = true)
    public ChannelResponse getChannel(Long userId, Long channelId) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new CommonException(ErrorCode.CHANNEL_NOT_FOUND));

        boolean isMember = channelMemberRepository.existsByChannelIdAndUserId(channelId, userId);
        if (!isMember) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }

        return toChannelResponse(channel, userId);
    }

    @Transactional
    public void markAsRead(Long userId, Long channelId, Long lastReadMessageId) {
        ChannelMember member = channelMemberRepository.findByChannelIdAndUserId(channelId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED));

        member.setLastReadAt(OffsetDateTime.now());
        member.setUnreadCount(0);
        channelMemberRepository.save(member);
    }

    private MessageResponse toMessageResponse(Message message) {
        String replyContent = null;
        if (message.getReplyTo() != null) {
            replyContent = message.getReplyTo().getContent();
            if (replyContent != null && replyContent.length() > 100) {
                replyContent = replyContent.substring(0, 100) + "...";
            }
        }

        List<AttachmentResponse> attachments = message.getAttachments().stream()
                .map(this::toAttachmentResponse)
                .collect(Collectors.toList());

        return new MessageResponse(
                message.getId(),
                message.getChannel().getId(),
                message.getSender().getId(),
                message.getSender().getDisplayName(),
                message.getSender().getUsername(),
                message.getContent(),
                message.getSentAt(),
                message.getReplyTo() != null ? message.getReplyTo().getId() : null,
                replyContent,
                message.getStatus(),
                attachments
        );
    }

    private AttachmentResponse toAttachmentResponse(Attachment attachment) {
        // Generate thumbnail URL if thumbnail exists
        String thumbnailUrl = null;
        if (attachment.getThumbnailStorageKey() != null) {
            thumbnailUrl = "/api/attachments/" + attachment.getId() + "/thumbnail";
        }

        return new AttachmentResponse(
                attachment.getId(),
                attachment.getUrl(),
                thumbnailUrl,
                attachment.getFileName(),
                attachment.getMimeType(),
                attachment.getSizeBytes(),
                attachment.isImage(),
                attachment.isVideo(),
                attachment.isAudio(),
                attachment.getUploadedAt()
        );
    }

    @Transactional
    public void markMessageAsDelivered(Long messageId, Long userId) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new CommonException(ErrorCode.MESSAGE_NOT_FOUND));

        // Only update if current status is SENT
        if (message.getStatus() == MessageStatus.SENT) {
            message.setStatus(MessageStatus.DELIVERED);
            messageRepository.save(message);

            // Broadcast status update
            broadcastStatusUpdate(message, userId);
        }
    }

    @Transactional
    public void markMessagesAsRead(Long userId, Long channelId, List<Long> messageIds) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        for (Long messageId : messageIds) {
            Message message = messageRepository.findById(messageId).orElse(null);
            if (message == null) continue;

            // Skip if user is the sender
            if (message.getSender().getId().equals(userId)) continue;

            // Check if already read by this user
            if (messageReadReceiptRepository.existsByMessageIdAndUserId(messageId, userId)) {
                continue;
            }

            // Create read receipt
            MessageReadReceipt receipt = MessageReadReceipt.builder()
                    .message(message)
                    .user(user)
                    .build();
            messageReadReceiptRepository.save(receipt);

            // Update message status to READ if not already
            if (message.getStatus() != MessageStatus.READ) {
                message.setStatus(MessageStatus.READ);
                messageRepository.save(message);

                // Broadcast status update to sender
                broadcastStatusUpdate(message, userId);
            }
        }
    }

    @Transactional
    public void markChannelAsRead(Long userId, Long channelId) {
        // Get all unread messages in channel that user hasn't read
        List<Message> unreadMessages = messageRepository.findUnreadMessagesInChannel(channelId, userId);

        if (!unreadMessages.isEmpty()) {
            List<Long> messageIds = unreadMessages.stream()
                    .map(Message::getId)
                    .collect(Collectors.toList());
            markMessagesAsRead(userId, channelId, messageIds);
        }

        // Also update channel member's read status
        ChannelMember member = channelMemberRepository.findByChannelIdAndUserId(channelId, userId)
                .orElse(null);
        if (member != null) {
            member.setLastReadAt(OffsetDateTime.now());
            member.setUnreadCount(0);
            channelMemberRepository.save(member);
        }
    }

    private void broadcastStatusUpdate(Message message, Long readByUserId) {
        MessageStatusUpdate update = new MessageStatusUpdate(
                message.getId(),
                message.getChannel().getId(),
                message.getStatus(),
                readByUserId,
                OffsetDateTime.now()
        );

        // Send to the message sender's user queue
        messagingTemplate.convertAndSendToUser(
                message.getSender().getId().toString(),
                "/queue/message-status",
                new WebSocketMessage("MESSAGE_STATUS_UPDATE", update)
        );
    }

    private ChannelResponse toChannelResponse(Channel channel, Long currentUserId) {
        List<ChannelMember> members = channelMemberRepository.findByChannelId(channel.getId());

        List<ChannelMemberInfo> memberInfos = members.stream()
                .map(m -> new ChannelMemberInfo(
                        m.getUser().getId(),
                        m.getUser().getDisplayName(),
                        m.getUser().getUsername(),
                        m.getUser().getIsOnline(),
                        m.getUser().getLastSeen()
                ))
                .collect(Collectors.toList());

        // Get last message info
        String lastMessageContent = null;
        String lastMessageSenderName = null;
        Page<Message> lastMessages = messageRepository.findByChannelIdOrderBySentAtDesc(
                channel.getId(), PageRequest.of(0, 1));
        if (!lastMessages.isEmpty()) {
            Message lastMessage = lastMessages.getContent().get(0);
            lastMessageContent = lastMessage.getContent();
            if (lastMessageContent != null && lastMessageContent.length() > 50) {
                lastMessageContent = lastMessageContent.substring(0, 50) + "...";
            }
            lastMessageSenderName = lastMessage.getSender().getDisplayName();
        }

        // Get unread count for current user
        int unreadCount = 0;
        var currentMember = members.stream()
                .filter(m -> m.getUser().getId().equals(currentUserId))
                .findFirst();
        if (currentMember.isPresent()) {
            unreadCount = currentMember.get().getUnreadCount();
        }

        // For DM, use the other user's name as channel name
        String displayName = channel.getName();
        if (channel.getType() == ChannelType.DM) {
            displayName = memberInfos.stream()
                    .filter(m -> !m.userId().equals(currentUserId))
                    .map(ChannelMemberInfo::displayName)
                    .findFirst()
                    .orElse(channel.getName());
        }

        return new ChannelResponse(
                channel.getId(),
                channel.getWorkspace().getId(),
                displayName,
                channel.getType(),
                channel.isPrivate(),
                channel.getCreatedAt(),
                channel.getLastMessageAt(),
                lastMessageContent,
                lastMessageSenderName,
                unreadCount,
                memberInfos
        );
    }

    /**
     * Private/DM/group: must already be a member. Public named channels: any
     * workspace member may post, and is auto-joined so RLS message policies apply.
     */
    private void ensureCanPost(Channel channel, User user) {
        Long userId = user.getId();
        if (channelMemberRepository.existsByChannelIdAndUserId(channel.getId(), userId)) {
            return;
        }
        if (channel.isPrivate() || channel.getType() == ChannelType.DM || channel.getType() == ChannelType.GROUP) {
            throw new CommonException(ErrorCode.NOT_CHANNEL_MEMBER);
        }
        workspaceMemberRepository.findByWorkspaceIdAndUserId(channel.getWorkspace().getId(), userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_MEMBER));
        createChannelMember(channel, user);
    }

    /**
     * Search messages using PostgreSQL full-text search.
     *
     * @param userId The user performing the search
     * @param request The search request containing query and filters
     * @return Search results with highlighted content
     */
    @Transactional(readOnly = true)
    public SearchMessagesResponse searchMessages(Long userId, SearchMessagesRequest request) {
        // Validate query
        if (request.query() == null || request.query().trim().isEmpty()) {
            return new SearchMessagesResponse(List.of(), 0, request.page(), request.size(), false);
        }

        int page = Math.max(0, request.page());
        int size = Math.min(50, Math.max(1, request.size())); // Limit to 50 results per page

        Page<Message> messagePage;
        String query = buildTsQuery(request.query());

        if (request.channelId() != null) {
            // Search within a specific channel
            // Verify user is a member of the channel
            boolean isMember = channelMemberRepository.existsByChannelIdAndUserId(request.channelId(), userId);
            if (!isMember) {
                throw new CommonException(ErrorCode.ACCESS_DENIED);
            }
            messagePage = messageRepository.searchMessagesInChannel(
                    request.channelId(), query,userId, PageRequest.of(page, size));
        } else {
            // Search across all channels in the workspace
            // Verify user is a member of the workspace
            workspaceMemberRepository.findByWorkspaceIdAndUserId(request.workspaceId(), userId)
                    .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED));
            messagePage = messageRepository.searchMessages(
                    request.workspaceId(), query,userId, PageRequest.of(page, size));
        }

        List<SearchResultItem> results = messagePage.getContent().stream()
                .map(message -> toSearchResultItem(message, query))
                .collect(Collectors.toList());

        return new SearchMessagesResponse(
                results,
                messagePage.getTotalElements(),
                page,
                size,
                messagePage.hasNext()
        );
    }

    public String buildTsQuery(String input) {
        if (input == null || input.trim().isEmpty()) {
            return "";
        }

        return Arrays.stream(input.trim().split("\\s+"))
                .map(word -> word + ":*")   // prefix match
                .collect(Collectors.joining(" & ")); // AND between words
    }

    private SearchResultItem toSearchResultItem(Message message, String query) {
        Channel channel = message.getChannel();
        User sender = message.getSender();

        // Create highlighted content by wrapping matching terms with <mark> tags
        String highlightedContent = highlightSearchTerms(message.getContent(), query);

        return new SearchResultItem(
                message.getId(),
                channel.getId(),
                channel.getName(),
                channel.getType(),
                sender.getId(),
                sender.getDisplayName(),
                sender.getUsername(),
                message.getContent(),
                highlightedContent,
                message.getSentAt()
        );
    }

    private String highlightSearchTerms(String content, String query) {
        if (content == null || query == null) {
            return content;
        }

        // Split query into words and highlight each
        String[] terms = query.toLowerCase().split("\\s+");
        String result = content;

        for (String term : terms) {
            if (!term.isEmpty()) {
                // Case-insensitive replacement with <mark> tags
                result = result.replaceAll("(?i)(" + java.util.regex.Pattern.quote(term) + ")", "<mark>$1</mark>");
            }
        }

        return result;
    }

    @Transactional
    public ChannelResponse getOrCreateGroup(Long userId, CreateChannelRequest request) {
        var membership = workspaceMemberRepository.findByWorkspaceIdAndUserId(request.workspaceId(), userId)
                .orElseThrow(() -> new CommonException(ErrorCode.ACCESS_DENIED));

        Set<Long> otherIds = new LinkedHashSet<>();
        for (Long memberId : request.memberIds()) {
            if (memberId != null && !memberId.equals(userId)) {
                otherIds.add(memberId);
            }
        }
        if (otherIds.isEmpty()) {
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }

        String name = request.name() == null ? "" : request.name().trim();
        if (name.isEmpty() || name.length() > 100) {
            throw new CommonException(ErrorCode.VALIDATION_ERROR);
        }
        if (channelRepository.existsByWorkspaceIdAndName(request.workspaceId(), name)) {
            throw new CommonException(ErrorCode.CHANNEL_ALREADY_EXISTS);
        }

        List<WorkspaceMember> presentMembers = workspaceMemberRepository.findByWorkspaceIdAndUserIds(
                request.workspaceId(), List.copyOf(otherIds));
        if (presentMembers.size() != otherIds.size()) {
            throw new CommonException(ErrorCode.USER_NOT_FOUND);
        }
        User currentUser = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        Channel group = Channel.builder()
                .workspace(membership.getWorkspace())
                .name(name)
                .type(ChannelType.GROUP)
                .isPrivate(true)
                .createdBy(currentUser)
                .build();

        group = channelRepository.save(group);
        createChannelMember(group, currentUser);
        for (WorkspaceMember member : presentMembers) {
            createChannelMember(group, member.getUser());
        }
        return toChannelResponse(group, userId);
    }
}

