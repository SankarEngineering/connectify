package com.sankar.core.config;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Queue processors run without an HTTP user; mark the thread as system
 * before the transaction opens a JDBC connection.
 */
@Aspect
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RlsScheduledAspect {

    @Around("@annotation(org.springframework.scheduling.annotation.Scheduled) && execution(* com.sankar.core.service..*(..))")
    public Object runAsSystem(ProceedingJoinPoint joinPoint) throws Throwable {
        RlsContext.runAsSystem();
        try {
            return joinPoint.proceed();
        } finally {
            RlsContext.clear();
        }
    }
}
