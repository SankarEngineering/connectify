package com.sankar.core.dto;

import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.MessageStatus;
import com.sankar.core.model.enums.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public class ChatDTOs {

    // Message DTOs
    public record SendMessageRequest(
            @NotNull Long channelId,
            @NotBlank @Size(max = 8000) String content,
            Long replyToId,
            String idempotentKey,
            List<Long> attachmentIds
    ) {}

    public record MessageResponse(
            Long id,
            Long channelId,
            Long senderId,
            String senderName,
            String senderUsername,
            String content,
            OffsetDateTime sentAt,
            Long replyToId,
            String replyToContent,
            MessageStatus status,
            List<AttachmentResponse> attachments
    ) {}

    // Attachment DTOs
    public record AttachmentResponse(
            Long id,
            String url,
            String thumbnailUrl,
            String fileName,
            String mimeType,
            Long sizeBytes,
            boolean isImage,
            boolean isVideo,
            boolean isAudio,
            OffsetDateTime uploadedAt
    ) {}

    public record UploadAttachmentResponse(
            Long id,
            String url,
            String thumbnailUrl,
            String fileName,
            String mimeType,
            Long sizeBytes
    ) {}

    // Message status update DTO for WebSocket broadcasts
    public record MessageStatusUpdate(
            Long messageId,
            Long channelId,
            MessageStatus status,
            Long userId,
            OffsetDateTime timestamp
    ) {}

    public record MessageListResponse(
            List<MessageResponse> messages,
            boolean hasMore
    ) {}

    // Channel/Conversation DTOs
    public record ChannelResponse(
            Long id,
            Long workspaceId,
            String name,
            ChannelType type,
            boolean isPrivate,
            OffsetDateTime createdAt,
            OffsetDateTime lastMessageAt,
            String lastMessageContent,
            String lastMessageSenderName,
            int unreadCount,
            List<ChannelMemberInfo> members
    ) {}

    public record ChannelMemberInfo(
            Long userId,
            String displayName,
            String username,
            boolean isOnline,
            OffsetDateTime lastSeen
    ) {}

    public record CreateDMRequest(
            @NotNull Long workspaceId,
            @NotNull Long otherUserId
    ) {}

    public record CreateChannelRequest(
            @NotNull Long workspaceId,
            @NotBlank @Size(max = 100) String name,
            ChannelType type,
            List<Long> memberIds
    ) {
        public CreateChannelRequest {
            memberIds = memberIds == null ? List.of() : memberIds;
        }
    }

    public record RecentChatsResponse(
            List<ChannelResponse> channels
    ) {}

    // Notification DTOs
    public record NotificationResponse(
            Long id,
            NotificationType type,
            String title,
            String content,
            Long referenceId,
            String referenceType,
            boolean isRead,
            OffsetDateTime createdAt
    ) {}

    public record NotificationListResponse(
            List<NotificationResponse> notifications,
            long unreadCount
    ) {}

    // Presence DTOs
    public record UserPresence(
            Long userId,
            boolean isOnline,
            OffsetDateTime lastSeen
    ) {}

    public record PresenceUpdate(
            Long userId,
            boolean isOnline
    ) {}

    // WebSocket message types
    public record WebSocketMessage(
            String type,
            Object payload
    ) {}

    public record TypingIndicator(
            Long channelId,
            Long userId,
            String username,
            boolean isTyping
    ) {}

    public record ReadReceipt(
            Long channelId,
            Long userId,
            Long lastReadMessageId
    ) {}

    public record MarkMessagesReadRequest(
            Long channelId,
            java.util.List<Long> messageIds
    ) {}

    // Search DTOs
    public record SearchMessagesRequest(
            Long workspaceId,
            Long channelId,  // Optional - if provided, search only in this channel
            String query,
            SearchType searchType,
            int page,
            int size
    ) {}

    public enum SearchType{
        MESSAGE,
        USER
    }

    public record SearchResultItem(
            Long id,
            Long channelId,
            String channelName,
            ChannelType channelType,
            Long senderId,
            String senderName,
            String senderUsername,
            String content,
            String highlightedContent,  // Content with search terms highlighted
            OffsetDateTime sentAt
    ) {}

    public record SearchMessagesResponse(
            List<SearchResultItem> results,
            long totalCount,
            int page,
            int size,
            boolean hasMore
    ) {}
}

