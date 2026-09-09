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

/**
 * Re-applies RLS GUCs on Hibernate's JDBC connection when a service method
 * already holds one. Primary enforcement is {@link RlsAwareDataSource} on
 * checkout (same pooled connection Hibernate uses). This aspect cannot sit
 * inside {@code TransactionInterceptor} (both are lowest-precedence), so it
 * is a best-effort refresh, not SET LOCAL by itself.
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
        applyOnHibernateConnection();
        return joinPoint.proceed();
    }

    /**
     * Re-apply GUCs on Hibernate's JDBC connection. Safe no-op when this aspect
     * sits outside {@code TransactionInterceptor} and no connection is open yet;
     * {@link RlsAwareDataSource} then applies them on checkout.
     */
    private void applyOnHibernateConnection() {
        if (RlsContext.getCurrentUserId() == null && !RlsContext.isSystem()) {
            return;
        }
        try {
            Session session = entityManager.unwrap(Session.class);
            session.doWork(RlsSession::apply);
        } catch (Exception e) {
            log.debug("RLS GUC not applied yet (connection may still be lazy): {}", e.getMessage());
        }
    }
}
