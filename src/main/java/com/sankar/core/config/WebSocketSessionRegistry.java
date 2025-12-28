package com.sankar.core.config;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.service.UserManagementRepositoryService;
import com.sankar.core.adapter.output.service.redis.KeyValueStore;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.context.event.EventListener;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Slf4j
public class WebSocketSessionRegistry {

    private final Map<Long, String> userToSessionId = new ConcurrentHashMap<>();
    private final Map<String, Long> sessionIdToUser = new ConcurrentHashMap<>();

    private final UserManagementRepositoryService userManagementRepositoryService;

    private final KeyValueStore keyValueStore;
    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketSessionRegistry(UserManagementRepositoryService userManagementRepositoryService, KeyValueStore keyValueStore, SimpMessagingTemplate messagingTemplate) {
        this.userManagementRepositoryService = userManagementRepositoryService;
        this.keyValueStore = keyValueStore;
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Registers the user-session association after successful CONNECT
     */
    @EventListener
    public void handleSessionConnected(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());

        // Retrieve sessionId from the outer CONNECTED message
        String sessionId = accessor.getSessionId();
        
        // Check if user is authenticated
        if (event.getUser() == null) {
            log.warn("WebSocket connection without authentication for session: {}", sessionId);
            sendErrorAndClose(sessionId, "Authentication required");
            return;
        }

        if (!(event.getUser() instanceof UsernamePasswordAuthenticationToken)) {
            log.warn("WebSocket connection with invalid authentication type for session: {}", sessionId);
            sendErrorAndClose(sessionId, "Invalid authentication");
            return;
        }

        UsernamePasswordAuthenticationToken user = (UsernamePasswordAuthenticationToken) event.getUser();
        try {
            String name = user.getName();
            if (name == null || name.isEmpty()) {
                log.warn("WebSocket connection with null/empty username for session: {}", sessionId);
                sendErrorAndClose(sessionId, "Invalid user credentials");
                return;
            }

            Optional<UserEntity> userEntity = userManagementRepositoryService.findByUserName(name);
            if (userEntity.isPresent()) {
                Long userId = userEntity.get().getId();
                userToSessionId.put(userId, sessionId);
                sessionIdToUser.put(sessionId, userId);
                keyValueStore.sAdd("online", String.valueOf(userId));
                log.info("User {} connected with session {}", userId, sessionId);
            } else {
                log.warn("User not found in database: {} for session: {}", name, sessionId);
                sendErrorAndClose(sessionId, "User not found");
            }
        } catch (Exception e) {
            log.error("Unable to connect client session: {}, error: {}", sessionId, e.getMessage(), e);
            sendErrorAndClose(sessionId, "Unable to get user details: " + e.getMessage());
        }
    }

    private void sendErrorAndClose(String sessionId, String errorMessage) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.create(StompCommand.ERROR);
        headerAccessor.setMessage(errorMessage);
        headerAccessor.setSessionId(sessionId);
        headerAccessor.setLeaveMutable(true);

        messagingTemplate.convertAndSendToUser(
                sessionId,
                "/queue/error",  // Any destination; the client may subscribe if desired, but ERROR frame closes regardless
                "Error: " + errorMessage,
                headerAccessor.getMessageHeaders()
        );
    }

    /**
     * Removes the association on DISCONNECT
     */
    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        Long userId = sessionIdToUser.remove(sessionId);

        if (userId != null) {
            userToSessionId.remove(userId);
            keyValueStore.sRemove("online", String.valueOf(userId));
            log.info("User {} disconnected (session {})", userId, sessionId);
        } else {
            log.warn("Disconnect event received for unknown session: {}", sessionId);
        }
    }

       // Public utility methods
    public String getSessionId(Long userId) {
        return userToSessionId.get(userId);
    }

    public Long getUserId(String sessionId) {
        return sessionIdToUser.get(sessionId);
    }

    public boolean isUserOnline(Long userId) {
        return userToSessionId.containsKey(userId);
    }

}