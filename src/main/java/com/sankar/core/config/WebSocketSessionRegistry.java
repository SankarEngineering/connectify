package com.sankar.core.config;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.service.UserManagementRepositoryService;
import com.sankar.core.adapter.output.service.redis.KeyValueStore;
import com.sankar.core.adapter.output.service.redis.PostgresKeyValueStore;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.context.event.EventListener;

import java.security.Principal;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionRegistry {

    // Thread-safe map: userId -> WebSocketSession ID (or the session itself if needed)
    private final Map<Long, String> userToSessionId = new ConcurrentHashMap<>();
    private final Map<String, Long> sessionIdToUser = new ConcurrentHashMap<>();

    private final UserManagementRepositoryService userManagementRepositoryService;

    private final KeyValueStore keyValueStore;

    public WebSocketSessionRegistry(UserManagementRepositoryService userManagementRepositoryService, KeyValueStore keyValueStore) {
        this.userManagementRepositoryService = userManagementRepositoryService;
        this.keyValueStore = keyValueStore;
    }

    /**
     * Registers the user-session association after successful CONNECT
     */
    @EventListener
    public void handleSessionConnected(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());

        // Retrieve sessionId from the outer CONNECTED message
        String sessionId = accessor.getSessionId();
        UsernamePasswordAuthenticationToken user = (UsernamePasswordAuthenticationToken) event.getUser();
        String name = user.getName();
        Optional<UserEntity> userEntity = userManagementRepositoryService.findByUserName(name);
        if(userEntity.isPresent()){
            Long userId = userEntity.get().getId();
            userToSessionId.put(userId, sessionId);
            sessionIdToUser.put(sessionId, userId);
            keyValueStore.sAdd("online", String.valueOf(userId));
        }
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
            System.out.println("User " + userId + " disconnected (session " + sessionId + ")");
        }
        keyValueStore.sRemove("online", String.valueOf(userId));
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