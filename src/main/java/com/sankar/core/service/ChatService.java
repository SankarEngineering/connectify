package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.*;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.MessageQueueStatus;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final ChannelJpaRepository channelRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final MessageJpaRepository messageRepository;
    private final MessageQueueJpaRepository messageQueueRepository;
    private final UserJpaRepository userRepository;
    private final WorkspaceMemberJpaRepository workspaceMemberRepository;

    @Transactional
    public MessageResponse sendMessage(Long userId, SendMessageRequest request) {
        User sender = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));

        Channel channel = channelRepository.findById(request.channelId())
                .orElseThrow(() -> new CommonException(ErrorCode.CHANNEL_NOT_FOUND));

        // Verify user is a member of the channel
        boolean isMember = channelMemberRepository.existsByChannelIdAndUserId(channel.getId(), userId);
        if (!isMember) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }

        Message replyTo = null;
        if (request.replyToId() != null) {
            replyTo = messageRepository.findById(request.replyToId()).orElse(null);
        }

        Message message = Message.builder()
                .channel(channel)
                .sender(sender)
                .content(request.content())
                .replyTo(replyTo)
                .build();

        message = messageRepository.save(message);

        // Update channel's last message time
        channel.updateLastMessageAt();
        channelRepository.save(channel);

        // Add to message queue for async processing (notifications, etc.)
        MessageQueue queueItem = MessageQueue.builder()
                .message(message)
                .status(MessageQueueStatus.PENDING)
                .build();
        messageQueueRepository.save(queueItem);

        return toMessageResponse(message);
    }

    @Transactional(readOnly = true)
    public MessageListResponse getMessages(Long userId, Long channelId, int page, int size) {
        // Verify user is a member of the channel
        boolean isMember = channelMemberRepository.existsByChannelIdAndUserId(channelId, userId);
        if (!isMember) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }

        Page<Message> messagePage = messageRepository.findByChannelIdOrderBySentAtDesc(
                channelId, PageRequest.of(page, size));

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

        return new MessageResponse(
                message.getId(),
                message.getChannel().getId(),
                message.getSender().getId(),
                message.getSender().getDisplayName(),
                message.getSender().getUsername(),
                message.getContent(),
                message.getSentAt(),
                message.getReplyTo() != null ? message.getReplyTo().getId() : null,
                replyContent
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
                channel.getCreatedAt(),
                channel.getLastMessageAt(),
                lastMessageContent,
                lastMessageSenderName,
                unreadCount,
                memberInfos
        );
    }
}

