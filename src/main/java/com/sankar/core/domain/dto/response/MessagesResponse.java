package com.sankar.core.domain.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.sankar.core.adapter.output.entity.MessagesEntity;

import java.time.LocalDateTime;

public record MessagesResponse(
        Long id,
        Long userId,
        Long toUserId,
        String message,
        String clientId,
        String status,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss")
        LocalDateTime createdAt
) {

    /**
     * Maps a MessagesEntity to a MessagesResponse.
     * Includes null-safety checks for nested User objects.
     */
    public static MessagesResponse toMessageResponse(MessagesEntity messagesEntity) {
        if (messagesEntity == null) {
            return null;
        }

        return new MessagesResponse(
                messagesEntity.getId(),
                messagesEntity.getUser() != null ? messagesEntity.getUser().getId() : null,
                messagesEntity.getTo() != null ? messagesEntity.getTo().getId() : null,
                messagesEntity.getMessage(),
                messagesEntity.getClientId(),
                messagesEntity.getStatus().toString().toLowerCase(),
                messagesEntity.getCreatedTime() // Ensure this field name matches your Entity
        );
    }
}