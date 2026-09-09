package com.sankar.core.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.hibernate.Session;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Re-applies RLS GUCs on the Hibernate JDBC connection after the Spring
 * transaction has begun. The DataSource wrapper sets them on checkout; this
 * covers {@code SET LOCAL}-style transaction boundaries if the pool reused a
 * connection before {@link RlsContext} was populated.
 */
@Aspect
@Component
@Order(Ordered.LOWEST_PRECEDENCE - 10)
@Slf4j
public class RlsConnectionInterceptor {

    @PersistenceContext
    private EntityManager entityManager;

    @Around("@annotation(transactional) && execution(* com.sankar.core.service..*(..))")
    public Object setRlsContext(ProceedingJoinPoint joinPoint, Transactional transactional) throws Throwable {
        applyWhenTransactionActive();
        return joinPoint.proceed();
    }

    private void applyWhenTransactionActive() {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            return;
        }
        if (RlsContext.getCurrentUserId() == null && !RlsContext.isSystem()) {
            return;
        }
        try {
            Session session = entityManager.unwrap(Session.class);
            session.doWork(RlsSession::apply);
        } catch (Exception e) {
            log.warn("Failed to set RLS context on Hibernate connection: {}", e.getMessage());
        }
    }
}
