package com.sankar.core.config;

import com.sankar.core.service.PresenceService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Configuration
@EnableWebSocketMessageBroker
@Slf4j
public class WebSocketMessageBrokerConfig implements WebSocketMessageBrokerConfigurer {

    private final PresenceService presenceService;
    private final WebSocketHandshakeHandler webSocketHandshakeHandler;
    private final WebSocketAuthHandshakeInterceptor webSocketAuthHandshakeInterceptor;
    private final StompChannelSecurityInterceptor stompChannelSecurityInterceptor;
    private final String frontendUrl;

    public WebSocketMessageBrokerConfig(
            @Lazy PresenceService presenceService,
            WebSocketHandshakeHandler webSocketHandshakeHandler,
            WebSocketAuthHandshakeInterceptor webSocketAuthHandshakeInterceptor,
            StompChannelSecurityInterceptor stompChannelSecurityInterceptor,
            @Value("${frontend.url}") String frontendUrl) {
        this.presenceService = presenceService;
        this.webSocketHandshakeHandler = webSocketHandshakeHandler;
        this.webSocketAuthHandshakeInterceptor = webSocketAuthHandshakeInterceptor;
        this.stompChannelSecurityInterceptor = stompChannelSecurityInterceptor;
        this.frontendUrl = frontendUrl;
    }

    private final Map<String, Long> sessionUserMap = new ConcurrentHashMap<>();

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = allowedOrigins();
        registry.addEndpoint("/ws/chat")
                .setAllowedOrigins(origins)
                .setHandshakeHandler(webSocketHandshakeHandler)
                .addInterceptors(webSocketAuthHandshakeInterceptor)
                .withSockJS();
        registry.addEndpoint("/ws")
                .setAllowedOrigins(origins)
                .setHandshakeHandler(webSocketHandshakeHandler)
                .addInterceptors(webSocketAuthHandshakeInterceptor)
                .withSockJS();
        // Raw STOMP for the SPA. SockJS stays on /ws and /ws/chat.
        registry.addEndpoint("/ws/stomp")
                .setAllowedOrigins(origins)
                .setHandshakeHandler(webSocketHandshakeHandler)
                .addInterceptors(webSocketAuthHandshakeInterceptor);
    }

    /**
     * Browsers treat localhost and 127.0.0.1 as different origins. The SPA is
     * opened on either one during local development.
     */
    private String[] allowedOrigins() {
        String clean = frontendUrl == null ? "" : frontendUrl.trim();
        LinkedHashSet<String> origins = new LinkedHashSet<>();
        if (!clean.isEmpty()) {
            origins.add(clean);
            if (clean.contains("://localhost")) {
                origins.add(clean.replace("://localhost", "://127.0.0.1"));
            } else if (clean.contains("://127.0.0.1")) {
                origins.add(clean.replace("://127.0.0.1", "://localhost"));
            }
        }
        return origins.toArray(String[]::new);
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(stompChannelSecurityInterceptor);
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
            boolean hasOtherSessions = sessionUserMap.containsValue(userId);
            if (!hasOtherSessions) {
                presenceService.setUserOffline(userId);
            }
            log.debug("WebSocket disconnected: session={}, userId={}", sessionId, userId);
        }
    }

    private Long extractUserId(Principal principal) {
        if (principal instanceof WebSocketHandshakeHandler.UserIdPrincipal userIdPrincipal) {
            return userIdPrincipal.getUserId();
        }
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
