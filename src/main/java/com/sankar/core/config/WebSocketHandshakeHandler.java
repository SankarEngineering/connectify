package com.sankar.core.config;

import com.sankar.core.entity.User;
import com.sankar.core.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.support.DefaultHandshakeHandler;

import java.security.Principal;
import java.util.Map;

/**
 * Custom handshake handler that creates a principal with the user ID as the name.
 * This allows us to use convertAndSendToUser with user IDs.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketHandshakeHandler extends DefaultHandshakeHandler {

    private final UserService userService;

    @Override
    protected Principal determineUser(ServerHttpRequest request, WebSocketHandler wsHandler, Map<String, Object> attributes) {
        Principal principal = request.getPrincipal();
        
        if (principal instanceof OAuth2AuthenticationToken oauth2Token) {
            OAuth2User principal1 = oauth2Token.getPrincipal();
            if(principal1 == null) {
                log.error("Error determining user for WebSocket handshake");
            }
            String email = principal1.getAttribute("email");
            if (email != null) {
                try {
                    User user = userService.findByEmail(email).orElse(null);
                    if (user != null) {
                        Long userId = user.getId();
                        log.debug("WebSocket handshake for user: {} (ID: {})", email, userId);
                        // Return a principal with the user ID as the name
                        return new UserIdPrincipal(userId, oauth2Token);
                    }
                } catch (Exception e) {
                    log.error("Error determining user for WebSocket handshake", e);
                }
            }
        }
        
        return principal;
    }

    /**
     * Custom principal that uses the user ID as the name.
     */
    public static class UserIdPrincipal implements Principal {
        private final Long userId;
        private final OAuth2AuthenticationToken originalToken;

        public UserIdPrincipal(Long userId, OAuth2AuthenticationToken originalToken) {
            this.userId = userId;
            this.originalToken = originalToken;
        }

        @Override
        public String getName() {
            return userId.toString();
        }

        public Long getUserId() {
            return userId;
        }

        public OAuth2AuthenticationToken getOriginalToken() {
            return originalToken;
        }
    }
}

