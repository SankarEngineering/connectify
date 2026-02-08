package com.sankar.core.config;

import com.sankar.core.service.PresenceService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Configuration
@EnableWebSocketMessageBroker
@Slf4j
public class WebSocketMessageBrokerConfig implements WebSocketMessageBrokerConfigurer {

    private final PresenceService presenceService;
    private final WebSocketHandshakeHandler webSocketHandshakeHandler;

    public WebSocketMessageBrokerConfig(@Lazy PresenceService presenceService,
                                         WebSocketHandshakeHandler webSocketHandshakeHandler) {
        this.presenceService = presenceService;
        this.webSocketHandshakeHandler = webSocketHandshakeHandler;
    }

    // Track connected sessions to user IDs
    private final Map<String, Long> sessionUserMap = new ConcurrentHashMap<>();

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/chat")
                .setAllowedOriginPatterns("*")
                .setHandshakeHandler(webSocketHandshakeHandler)
                .withSockJS();
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .setHandshakeHandler(webSocketHandshakeHandler)
                .withSockJS();
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        Principal principal = headerAccessor.getUser();

        if (principal != null) {
            Long userId = extractUserId(principal);
            if (userId != null) {
                sessionUserMap.put(sessionId, userId);
                presenceService.setUserOnline(userId);
                log.debug("WebSocket connected: session={}, userId={}", sessionId, userId);
            }
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();

        Long userId = sessionUserMap.remove(sessionId);
        if (userId != null) {
            // Check if user has other active sessions
            boolean hasOtherSessions = sessionUserMap.containsValue(userId);
            if (!hasOtherSessions) {
                presenceService.setUserOffline(userId);
            }
            log.debug("WebSocket disconnected: session={}, userId={}", sessionId, userId);
        }
    }

    private Long extractUserId(Principal principal) {
        // First check if it's our custom UserIdPrincipal
        if (principal instanceof WebSocketHandshakeHandler.UserIdPrincipal userIdPrincipal) {
            return userIdPrincipal.getUserId();
        }
        // Fallback to parsing from principal name (which should be the user ID)
        if (principal != null) {
            try {
                return Long.parseLong(principal.getName());
            } catch (NumberFormatException e) {
                log.warn("Could not parse userId from principal name: {}", principal.getName());
            }
        }
        return null;
    }
}

