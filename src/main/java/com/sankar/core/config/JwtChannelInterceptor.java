package com.sankar.core.config;

import com.sankar.core.adapter.output.service.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;

@Component
public class JwtChannelInterceptor implements ChannelInterceptor {

    private static final Logger logger = LoggerFactory.getLogger(JwtChannelInterceptor.class);
    
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public JwtChannelInterceptor(JwtService jwtService, UserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
            logger.debug("WebSocket CONNECT request received");
            // Extract token: prefer custom header, fallback to query parameter if needed
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            String token = null;

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                token = authHeader.substring(7);
                logger.debug("Token extracted from Authorization header");
            } else {
                // Optional fallback for query parameter (e.g., ?token=...)
                String tokenParam = accessor.getFirstNativeHeader("token");
                if (tokenParam != null) {
                    token = tokenParam;
                    logger.debug("Token extracted from token header");
                }
            }

            if (token == null || token.trim().isEmpty()) {
                logger.warn("WebSocket connection without authentication token - rejecting");
                return null; // Reject connection without token
            }

            // Validate token
            try {
                // Check if token is expired (this might throw if token is malformed)
                if (jwtService.isTokenExpired(token)) {
                    logger.warn("WebSocket connection with expired token - rejecting");
                    return null; // Reject connection with expired token
                }

                String username = jwtService.extractUsername(token);
                if (username == null || username.trim().isEmpty()) {
                    logger.warn("WebSocket connection with token that has no username - rejecting");
                    return null; // Reject connection with invalid token
                }

                UserDetails userDetails = userDetailsService.loadUserByUsername(username);
                if (jwtService.validateAccessToken(token, userDetails)) {
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                    accessor.setUser(authentication);
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    logger.info("WebSocket connection authenticated for user: {}", username);
                } else {
                    logger.warn("Invalid access token for user: {} - rejecting", username);
                    return null; // Reject connection with invalid token
                }
            } catch (Exception e) {
                logger.error("Error validating token during WebSocket connection: {} - rejecting", e.getMessage(), e);
                return null; // Reject connection on error
            }
        }

        // Handle DISCONNECT command for cleanup
        if (accessor != null && StompCommand.DISCONNECT.equals(accessor.getCommand())) {
            logger.debug("WebSocket DISCONNECT request received for session: {}", accessor.getSessionId());
            // Clear security context on disconnect
            if (accessor.getUser() != null) {
                SecurityContextHolder.clearContext();
                logger.debug("Security context cleared for session: {}", accessor.getSessionId());
            }
        }

        if (accessor != null && accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth) {
            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        return message;
    }
}