package com.sankar.core.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketTokenFilter implements ChannelInterceptor {

    private final JwtDecoder jwtDecoder;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            List<String> authorization = accessor.getNativeHeader("Authorization");
            if (authorization != null && !authorization.isEmpty()) {
                String bearerToken = authorization.get(0);
                String token = bearerToken.startsWith("Bearer ") ? bearerToken.substring(7) : bearerToken;
                try {
                    Jwt jwt = jwtDecoder.decode(token);
                    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
                    AbstractAuthenticationToken auth = converter.convert(jwt);
                    accessor.setUser(auth);
                    log.info("WebSocket Authenticated User: {}", auth.getName());
                } catch (Exception e) {
                    log.error("WebSocket Token Validation Failed: {}", e.getMessage());
                }
            } else {
                log.warn("WebSocket Connection attempt without Authorization header");
            }
        }
        return message;
    }
}