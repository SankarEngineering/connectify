package com.sankar.core.controller;

import com.sankar.core.config.RlsContext;
import com.sankar.core.config.WebSocketHandshakeHandler;
import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.service.ChannelRealtimeAccessService;
import com.sankar.core.service.ChatService;
import com.sankar.core.service.PresenceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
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
    private final ChannelRealtimeAccessService channelRealtimeAccessService;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload SendMessageRequest request, Principal principal) {
        Long userId = requireUserId(principal);
        if (userId == null) {
            return;
        }
        RlsContext.setCurrentUserId(userId);
        try {
            chatService.sendMessage(userId, request);
            log.debug("Message sent via WebSocket: channelId={}, userId={}", request.channelId(), userId);
        } catch (Exception e) {
            log.error("Failed to send message: {}", e.getMessage());
            messagingTemplate.convertAndSendToUser(
                    userId.toString(),
                    "/queue/errors",
                    new WebSocketMessage("ERROR", e.getMessage())
            );
        } finally {
            RlsContext.clear();
        }
    }

    @MessageMapping("/chat.typing.{channelId}")
    public void handleTyping(
            @DestinationVariable Long channelId,
            @Payload TypingIndicator indicator,
            Principal principal
    ) {
        Long userId = requireUserId(principal);
        if (userId == null) {
            return;
        }
        RlsContext.setCurrentUserId(userId);
        try {
            if (!channelRealtimeAccessService.canAccessRealtime(userId, channelId)) {
                return;
            }
            messagingTemplate.convertAndSend(
                    "/topic/channel." + channelId + ".typing",
                    new TypingIndicator(channelId, userId, indicator.username(), indicator.isTyping())
            );
        } finally {
            RlsContext.clear();
        }
    }

    @MessageMapping("/chat.read.{channelId}")
    public void handleReadReceipt(
            @DestinationVariable Long channelId,
            @Payload ReadReceipt receipt,
            Principal principal
    ) {
        Long userId = requireUserId(principal);
        if (userId == null) {
            return;
        }
        RlsContext.setCurrentUserId(userId);
        try {
            if (!channelRealtimeAccessService.canAccessRealtime(userId, channelId)) {
                return;
            }
            chatService.markAsRead(userId, channelId, receipt.lastReadMessageId());
            messagingTemplate.convertAndSend(
                    "/topic/channel." + channelId + ".read",
                    new ReadReceipt(channelId, userId, receipt.lastReadMessageId())
            );
        } catch (Exception e) {
            log.error("Failed to process read receipt: {}", e.getMessage());
        } finally {
            RlsContext.clear();
        }
    }

    @MessageMapping("/presence.heartbeat")
    public void handleHeartbeat(Principal principal) {
        Long userId = requireUserId(principal);
        if (userId != null) {
            presenceService.updateLastSeen(userId);
        }
    }

    private Long requireUserId(Principal principal) {
        if (principal == null) {
            log.warn("STOMP message without principal");
            return null;
        }
        if (principal instanceof WebSocketHandshakeHandler.UserIdPrincipal userIdPrincipal) {
            return userIdPrincipal.getUserId();
        }
        try {
            return Long.parseLong(principal.getName());
        } catch (NumberFormatException e) {
            log.warn("Could not parse userId from principal name: {}", principal.getName());
            return null;
        }
    }
}
