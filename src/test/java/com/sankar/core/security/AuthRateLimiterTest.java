package com.sankar.core.security;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class AuthRateLimiterTest {

    @Test
    void rejectsAfterMaxAttemptsInWindow() {
        AuthRateLimiter limiter = new AuthRateLimiter();
        assertThat(limiter.tryAcquire("verify:ada@example.com", 2, Duration.ofMinutes(15))).isTrue();
        assertThat(limiter.tryAcquire("verify:ada@example.com", 2, Duration.ofMinutes(15))).isTrue();
        assertThat(limiter.tryAcquire("verify:ada@example.com", 2, Duration.ofMinutes(15))).isFalse();
        assertThat(limiter.tryAcquire("verify:other@example.com", 2, Duration.ofMinutes(15))).isTrue();
    }
}
