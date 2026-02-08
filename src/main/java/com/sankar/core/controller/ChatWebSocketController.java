package com.sankar.core.controller;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.service.ChatService;
import com.sankar.core.service.PresenceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatWebSocketController {

    private final ChatService chatService;
    private final PresenceService presenceService;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload SendMessageRequest request, Principal principal) {
        if (principal == null) {
            log.warn("Received message from unauthenticated user");
            return;
        }

        Long userId = extractUserId(principal);
        if (userId == null) {
            log.warn("Could not extract userId from principal");
            return;
        }

        try {
            MessageResponse response = chatService.sendMessage(userId, request);
            log.debug("Message sent via WebSocket: channelId={}, userId={}", request.channelId(), userId);
        } catch (Exception e) {
            log.error("Failed to send message: {}", e.getMessage());
            // Send error back to user
            messagingTemplate.convertAndSendToUser(
                    userId.toString(),
                    "/queue/errors",
                    new WebSocketMessage("ERROR", e.getMessage())
            );
        }
    }

    @MessageMapping("/chat.typing.{channelId}")
    public void handleTyping(
            @DestinationVariable Long channelId,
            @Payload TypingIndicator indicator,
            Principal principal
    ) {
        if (principal == null) return;

        Long userId = extractUserId(principal);
        if (userId == null) return;

        // Broadcast typing indicator to channel
        messagingTemplate.convertAndSend(
                "/topic/channel." + channelId + ".typing",
                new TypingIndicator(channelId, userId, indicator.username(), indicator.isTyping())
        );
    }

    @MessageMapping("/chat.read.{channelId}")
    public void handleReadReceipt(
            @DestinationVariable Long channelId,
            @Payload ReadReceipt receipt,
            Principal principal
    ) {
        if (principal == null) return;

        Long userId = extractUserId(principal);
        if (userId == null) return;

        try {
            chatService.markAsRead(userId, channelId, receipt.lastReadMessageId());

            // Broadcast read receipt to channel
            messagingTemplate.convertAndSend(
                    "/topic/channel." + channelId + ".read",
                    new ReadReceipt(channelId, userId, receipt.lastReadMessageId())
            );
        } catch (Exception e) {
            log.error("Failed to process read receipt: {}", e.getMessage());
        }
    }

    @MessageMapping("/presence.heartbeat")
    public void handleHeartbeat(Principal principal) {
        if (principal == null) return;

        Long userId = extractUserId(principal);
        if (userId != null) {
            presenceService.updateLastSeen(userId);
        }
    }

    private Long extractUserId(Principal principal) {
        // The principal name should be set to the user ID during WebSocket authentication
        try {
            return Long.parseLong(principal.getName());
        } catch (NumberFormatException e) {
            log.warn("Could not parse userId from principal name: {}", principal.getName());
            return null;
        }
    }
}

