package com.sankar.core.config;

import com.sankar.core.service.UserService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filter that sets the RLS context from the authenticated user.
 * This runs after authentication and sets the user ID in RlsContext
 * which is then used by RlsConnectionInterceptor to set the PostgreSQL session variable.
 */
@Component
@Order(100) // Run after authentication filters
@RequiredArgsConstructor
@Slf4j
public class RlsContextFilter extends OncePerRequestFilter {

    private final UserService userService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        
        try {
            Long userId = resolveUserId(request);
            
            if (userId != null) {
                RlsContext.setCurrentUserId(userId);
                log.debug("Set RLS context for user ID: {}", userId);
            }
            
            filterChain.doFilter(request, response);
        } finally {
            // Always clear the context after the request
            RlsContext.clear();
        }
    }
    
    private Long resolveUserId(HttpServletRequest request) {
        // Try to get user ID from session first (email/password auth)
        HttpSession session = request.getSession(false);
        if (session != null) {
            Long userId = (Long) session.getAttribute("userId");
            if (userId != null) {
                return userId;
            }
        }
        
        // Try OAuth2 authentication
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            // Check if principal is the userId directly (from SessionAuthenticationFilter)
            if (auth.getPrincipal() instanceof Long principalUserId) {
                return principalUserId;
            }
            
            // Check OAuth2 user
            if (auth.getPrincipal() instanceof OAuth2User oauth2User) {
                String oauthId = oauth2User.getName();
                try {
                    var user = userService.findByOauthId(oauthId);
                    if (user.isPresent()) {
                        return user.get().getId();
                    }
                } catch (Exception e) {
                    log.debug("Could not find user by OAuth ID for RLS context: {}", oauthId);
                }
            }
        }
        
        return null;
    }
    
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        // Skip RLS context for public endpoints
        return path.startsWith("/api/auth/") 
            || path.startsWith("/swagger-ui")
            || path.startsWith("/v3/api-docs")
            || path.startsWith("/actuator")
            || path.startsWith("/ws")
            || path.equals("/error");
    }
}

