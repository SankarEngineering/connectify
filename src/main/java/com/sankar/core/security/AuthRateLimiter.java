package com.sankar.core.security;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding window limiter for auth endpoints and email codes.
 */
@Component
public class AuthRateLimiter {

    private final ConcurrentHashMap<String, List<Long>> hits = new ConcurrentHashMap<>();

    public boolean tryAcquire(String key, int maxAttempts, Duration window) {
        long now = System.currentTimeMillis();
        long cutoff = now - window.toMillis();
        List<Long> timestamps = hits.computeIfAbsent(key, ignored -> new ArrayList<>());
        synchronized (timestamps) {
            Iterator<Long> iterator = timestamps.iterator();
            while (iterator.hasNext()) {
                if (iterator.next() < cutoff) {
                    iterator.remove();
                }
            }
            if (timestamps.size() >= maxAttempts) {
                return false;
            }
            timestamps.add(now);
            return true;
        }
    }
}
