package com.sankar.core.config;

import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Aspect that sets the PostgreSQL session variable for RLS before transactional methods.
 * This ensures that the RLS context is set within the same transaction/connection.
 */
@Aspect
@Component
@Order(0) // Run before other aspects
@Slf4j
public class RlsConnectionInterceptor {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * Intercept all @Transactional methods in service classes and set RLS context.
     */
    @Around("@annotation(transactional) && execution(* com.sankar.core.service..*(..))")
    public Object setRlsContext(ProceedingJoinPoint joinPoint, Transactional transactional) throws Throwable {
        Long userId = RlsContext.getCurrentUserId();
        
        if (userId != null) {
            try {
                // SET LOCAL only affects the current transaction
                jdbcTemplate.execute("SET LOCAL app.current_user_id = '" + userId + "'");
                log.debug("Set RLS context for user ID: {} in method: {}", userId, joinPoint.getSignature().getName());
            } catch (Exception e) {
                log.warn("Failed to set RLS context: {}", e.getMessage());
            }
        }
        
        return joinPoint.proceed();
    }
}

