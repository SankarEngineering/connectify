package com.sankar.core.security;

import com.sankar.core.exception.ErrorCode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.Set;

/**
 * Throttles public auth routes so 6-digit codes cannot be sprayed cheaply.
 */
@Component
@RequiredArgsConstructor
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> LIMITED_PATHS = Set.of(
            "/api/auth/signup",
            "/api/auth/login",
            "/api/auth/verify-email",
            "/api/auth/resend-verification",
            "/api/auth/forgot-password",
            "/api/auth/reset-password"
    );

    private final AuthRateLimiter authRateLimiter;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path == null || !LIMITED_PATHS.contains(path);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String key = request.getRemoteAddr() + ":" + request.getRequestURI();
        int max = request.getRequestURI().contains("login") || request.getRequestURI().contains("verify")
                ? 10
                : 8;
        if (!authRateLimiter.tryAcquire(key, max, Duration.ofMinutes(15))) {
            response.setStatus(ErrorCode.RATE_LIMITED.getHttpStatus().value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("""
                    {"timestamp":"%s","status":%d,"code":"%s","message":"%s"}
                    """.formatted(
                    ZonedDateTime.now(ZoneOffset.UTC),
                    ErrorCode.RATE_LIMITED.getHttpStatus().value(),
                    ErrorCode.RATE_LIMITED.getCode(),
                    ErrorCode.RATE_LIMITED.getMessage()));
            return;
        }
        filterChain.doFilter(request, response);
    }
}
