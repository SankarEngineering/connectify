package com.sankar.core.components;

import java.time.Duration;

public interface CacheStore {

    void put(String key, String value, Duration ttl);

    String get(String key);

    boolean exists(String key);

    void delete(String key);

    void clearAll();

    String getOrLoad(String key, Duration ttl, CacheLoader loader);

    @FunctionalInterface
    interface CacheLoader {
        String load();
    }
}
