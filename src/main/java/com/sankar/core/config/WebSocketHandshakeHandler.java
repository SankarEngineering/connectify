package com.sankar.core.config;

import com.sankar.core.entity.User;
import com.sankar.core.service.UserService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.support.DefaultHandshakeHandler;

import java.security.Principal;
import java.util.Map;

/**
 * Handshake principal is always the numeric user id so STOMP user destinations
 * and channel ACLs share one identity for session and OAuth logins.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketHandshakeHandler extends DefaultHandshakeHandler {

    private final UserService userService;

    @Override
    protected Principal determineUser(ServerHttpRequest request, WebSocketHandler wsHandler, Map<String, Object> attributes) {
        User user = resolveUser(request);
        if (user == null) {
            log.warn("Rejecting WebSocket handshake without an authenticated user");
            return null;
        }
        if (user.isEmailAuthUser() && !Boolean.TRUE.equals(user.getEmailVerified())) {
            log.warn("Rejecting WebSocket handshake for unverified email user {}", user.getId());
            return null;
        }
        return new UserIdPrincipal(user.getId());
    }

    private User resolveUser(ServerHttpRequest request) {
        Principal principal = request.getPrincipal();
        if (principal instanceof UserIdPrincipal userIdPrincipal) {
            return userService.findById(userIdPrincipal.getUserId()).orElse(null);
        }
        if (principal instanceof OAuth2AuthenticationToken oauth2Token) {
            OAuth2User oauth2User = oauth2Token.getPrincipal();
            String name = firstNonBlank(oauth2User.getAttribute("name"), oauth2User.getAttribute("login"));
            String email = oauth2User.getAttribute("email");
            return userService.createUserIfNotExist(name, email, null, oauth2User.getName());
        }
        if (principal instanceof Authentication authentication) {
            if (authentication.getPrincipal() instanceof Long userId) {
                return userService.findById(userId).orElse(null);
            }
            if (authentication.getPrincipal() instanceof OAuth2User oauth2User) {
                String name = firstNonBlank(oauth2User.getAttribute("name"), oauth2User.getAttribute("login"));
                String email = oauth2User.getAttribute("email");
                return userService.createUserIfNotExist(name, email, null, oauth2User.getName());
            }
        }
        if (request instanceof ServletServerHttpRequest servletRequest) {
            HttpSession session = servletRequest.getServletRequest().getSession(false);
            if (session != null) {
                Object userId = session.getAttribute("userId");
                if (userId instanceof Long id) {
                    return userService.findById(id).orElse(null);
                }
            }
        }
        return null;
    }

    private static String firstNonBlank(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary;
        }
        return fallback;
    }

    public static class UserIdPrincipal implements Principal {
        private final Long userId;

        public UserIdPrincipal(Long userId) {
            this.userId = userId;
        }

        @Override
        public String getName() {
            return userId.toString();
        }

        public Long getUserId() {
            return userId;
        }
    }
}
