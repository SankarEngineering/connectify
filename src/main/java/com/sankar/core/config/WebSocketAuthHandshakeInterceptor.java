package com.sankar.core.config;

import com.sankar.core.entity.User;
import com.sankar.core.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.security.Principal;
import java.util.Map;

/**
 * SockJS/WebSocket HTTP handshake must already have a verified session.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketAuthHandshakeInterceptor implements HandshakeInterceptor {

    private final UserService userService;

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes) {
        if (!(request instanceof ServletServerHttpRequest servletRequest)) {
            return false;
        }
        Principal principal = request.getPrincipal();
        Object sessionUserId = servletRequest.getServletRequest().getSession(false) != null
                ? servletRequest.getServletRequest().getSession(false).getAttribute("userId")
                : null;
        if (principal == null && sessionUserId == null) {
            log.warn("WebSocket handshake rejected: not authenticated");
            return false;
        }
        if (sessionUserId instanceof Long userId) {
            User user = userService.findById(userId).orElse(null);
            if (user != null && user.isEmailAuthUser() && !Boolean.TRUE.equals(user.getEmailVerified())) {
                log.warn("WebSocket handshake rejected: email not verified");
                return false;
            }
        }
        return true;
    }

    @Override
    public void afterHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Exception exception) {
        // no-op
    }
}
