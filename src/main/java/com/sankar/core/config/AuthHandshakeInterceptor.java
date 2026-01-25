package com.sankar.core.config;

import com.sankar.core.adapter.output.service.JwtService;
import com.sankar.core.adapter.output.service.UserDetailsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

@Component
public class AuthHandshakeInterceptor implements HandshakeInterceptor {

    @Autowired
    JwtService jwtService;

    @Autowired
    UserDetailsService userDetailsService;

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes) {
        if (request instanceof ServletServerHttpRequest servletRequest) {
            try {
                String token = servletRequest.getServletRequest().getParameter("token");
                if (token == null || token.trim().isEmpty()) {
                    return false;
                }
                
                // Validate it's an access token before proceeding
                if (!jwtService.isAccessToken(token)) {
                    return false;
                }
                
                String username = jwtService.extractUsername(token);
                if (username == null || username.trim().isEmpty()) {
                    return false;
                }
                
                UserDetails user = userDetailsService.loadUserByUsername(username);
                if (!jwtService.validateAccessToken(token, user)) {
                    return false;
                }
                
                attributes.put("token", token);
                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(
                                user, null, user.getAuthorities());

                SecurityContextHolder.getContext().setAuthentication(auth);
                attributes.put("user", user);
                return true;
            } catch (Exception e) {
                // Invalid token or user not found - reject handshake
                return false;
            }
        }
        return false;
    }

    @Override
    public void afterHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Exception exception) {
    }
}
