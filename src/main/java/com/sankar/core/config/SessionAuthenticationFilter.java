package com.sankar.core.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

/**
 * Filter that checks for session-based authentication (email/password login).
 * If a valid session with userId exists, it creates an Authentication object
 * so Spring Security recognizes the user as authenticated.
 */
@Component
@Slf4j
public class SessionAuthenticationFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, 
                                    HttpServletResponse response, 
                                    FilterChain filterChain) throws ServletException, IOException {
        
        // Only process if not already authenticated
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            HttpSession session = request.getSession(false);
            
            if (session != null) {
                Long userId = (Long) session.getAttribute("userId");
                String userEmail = (String) session.getAttribute("userEmail");
                
                if (userId != null && userEmail != null) {
                    // Create authentication token for session-based auth
                    UsernamePasswordAuthenticationToken authentication = 
                        new UsernamePasswordAuthenticationToken(
                            userId,  // principal - we use userId
                            null,    // credentials - not needed
                            Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
                        );
                    
                    // Store additional details
                    authentication.setDetails(userEmail);
                    
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.debug("Session authentication set for user: {} ({})", userEmail, userId);
                }
            }
        }
        
        filterChain.doFilter(request, response);
    }
}

