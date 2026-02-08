package com.sankar.core.components;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class PostgresUnloggedCacheStore implements CacheStore {

    private final JdbcTemplate jdbcTemplate;

    public PostgresUnloggedCacheStore(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void put(String key, String value, Duration ttl) {

        long ttlSeconds = ttl.getSeconds();
        if (ttlSeconds <= 0) {
            throw new IllegalArgumentException("TTL must be > 0");
        }

        jdbcTemplate.update("""
            INSERT INTO user_cache(cache_key, cache_value, expires_at)
            VALUES (?, ?::jsonb, now() + (? || ' seconds')::interval)
            ON CONFLICT (cache_key)
            DO UPDATE SET cache_value = EXCLUDED.cache_value,
                          expires_at = EXCLUDED.expires_at,
                          updated_at = now()
        """, key, value, ttlSeconds);
    }

    @Override
    public String get(String key) {
        return jdbcTemplate.query("""
            SELECT cache_value::text
            FROM user_cache
            WHERE cache_key = ? AND expires_at > now()
        """, rs -> rs.next() ? rs.getString(1) : null, key);
    }

    @Override
    public boolean exists(String key) {
        Boolean exists = jdbcTemplate.query("""
            SELECT EXISTS (
                SELECT 1
                FROM user_cache
                WHERE cache_key = ? AND expires_at > now()
            )
        """, rs -> {
            rs.next();
            return rs.getBoolean(1);
        }, key);

        return Boolean.TRUE.equals(exists);
    }

    @Override
    public void delete(String key) {
        jdbcTemplate.update("DELETE FROM user_cache WHERE cache_key = ?", key);
    }

    @Override
    public void clearAll() {
        jdbcTemplate.update("TRUNCATE TABLE user_cache");
    }

    @Override
    public String getOrLoad(String key, Duration ttl, CacheLoader loader) {

        String value = get(key);
        if (value != null) {
            return value;
        }

        String loaded = loader.load();

        if (loaded != null) {
            put(key, loaded, ttl);
        }

        return loaded;
    }

    // cleanup every 60 sec
    @Scheduled(fixedDelay = 60000)
    public void cleanupExpired() {
        jdbcTemplate.update("DELETE FROM user_cache WHERE expires_at < now()");
    }
}
