package com.sankar.core.config;

import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Ensures RLS context is available before secured REST controllers are executed.
 */
@Aspect
@Component
// Must sit *after* Spring AOP's ExposeInvocationInterceptor (HIGHEST_PRECEDENCE + 1); an aspect at
// HIGHEST_PRECEDENCE runs before it and every advised controller call fails with
// "No MethodInvocation found". Still early enough to precede method-security and the controller body.
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@Slf4j
public class RlsControllerGuardAspect {

    @Before(
            "within(@org.springframework.web.bind.annotation.RestController *) " +
            "&& execution(public * com.sankar.core.controller..*(..)) " +
            "&& !within(com.sankar.core.controller.AuthController)"
    )
    public void ensureRlsContext(JoinPoint joinPoint) {
        if (RlsContext.getCurrentUserId() != null) {
            return;
        }

        log.warn("Missing RLS context before controller invocation: {}", joinPoint.getSignature().toShortString());
        throw new CommonException(ErrorCode.ACCESS_DENIED);
    }
}
