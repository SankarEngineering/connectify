package com.sankar.core.config;

import com.sankar.core.service.ChannelRealtimeAccessService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;

import java.security.Principal;

/**
 * Authorizes STOMP CONNECT/SUBSCRIBE/SEND. Topic broadcasts stay on
 * {@code /topic/channel.{id}} but only channel-eligible users may subscribe.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class StompChannelSecurityInterceptor implements ChannelInterceptor {

    private final ChannelRealtimeAccessService channelRealtimeAccessService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        StompCommand command = accessor.getCommand();
        if (command == null) {
            return message;
        }

        Long userId = extractUserId(accessor.getUser());
        if (userId != null) {
            RlsContext.setCurrentUserId(userId);
        }

        switch (command) {
            case CONNECT, SUBSCRIBE, SEND -> {
                if (userId == null) {
                    throw new MessageDeliveryException("Not authenticated");
                }
            }
            default -> {
                return message;
            }
        }

        if (command == StompCommand.SUBSCRIBE || command == StompCommand.SEND) {
            String destination = accessor.getDestination();
            if (StompDestinations.isUserQueue(destination) || StompDestinations.isPresence(destination)) {
                return message;
            }
            if (StompDestinations.isChatSend(destination)) {
                return message;
            }
            Long channelId = StompDestinations.channelIdFromDestination(destination);
            if (channelId != null && !channelRealtimeAccessService.canAccessRealtime(userId, channelId)) {
                log.warn("STOMP {} denied for user {} dest {}", command, userId, destination);
                throw new MessageDeliveryException("Not a member of this channel");
            }
            if (command == StompCommand.SUBSCRIBE && channelId == null
                    && destination != null && destination.startsWith("/topic/")) {
                throw new MessageDeliveryException("Subscription not allowed");
            }
        }
        return message;
    }

    @Override
    public void afterSendCompletion(Message<?> message, MessageChannel channel, boolean sent, Exception ex) {
        RlsContext.clear();
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof WebSocketHandshakeHandler.UserIdPrincipal userIdPrincipal) {
            return userIdPrincipal.getUserId();
        }
        if (principal != null) {
            try {
                return Long.parseLong(principal.getName());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
