package com.sankar.core.adapter.output.service.redis;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class PostgresKeyValueStore implements KeyValueStore {

    private final NamedParameterJdbcTemplate jdbc;

    public PostgresKeyValueStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // --- HASH OPERATIONS ---
    @Override
    public void hPut(String key, String field, String value) {
        String sql = """
            INSERT INTO kv_store (collection_key, sub_key, value) 
            VALUES (:key, :field, :val::jsonb) 
            ON CONFLICT (collection_key, sub_key) DO UPDATE SET value = EXCLUDED.value
            """;
        jdbc.update(sql, new MapSqlParameterSource()
                .addValue("key", key).addValue("field", field).addValue("val", value));
    }

    @Override
    public Map<String, String> hGetAll(String key) {
        String sql = "SELECT sub_key, value FROM kv_store WHERE collection_key = :key AND value IS NOT NULL";
        return jdbc.query(sql, new MapSqlParameterSource("key", key), rs -> {
            Map<String, String> map = new HashMap<>();
            while (rs.next()) {
                map.put(rs.getString("sub_key"), rs.getString("value"));
            }
            return map;
        });
    }

    // --- SET OPERATIONS ---
    @Override
    public void sAdd(String key, String member) {
        String sql = """
            INSERT INTO kv_store (collection_key, sub_key, value) 
            VALUES (:key, :member, NULL) 
            ON CONFLICT DO NOTHING
            """;
        jdbc.update(sql, new MapSqlParameterSource().addValue("key", key).addValue("member", member));
    }
    @Override
    public void sRemove(String key, String member) {
        String sql = """
        DELETE FROM kv_store
        WHERE collection_key = :key
        AND sub_key = :member
        """;

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("key", key)
                .addValue("member", member);

        jdbc.update(sql, params);
    }
    @Override
    public Set<String> sMembers(String key) {
        String sql = "SELECT sub_key FROM kv_store WHERE collection_key = :key AND value IS NULL";
        List<String> members = jdbc.queryForList(sql, new MapSqlParameterSource("key", key), String.class);
        return new HashSet<>(members);
    }

    @Override
    public boolean sIsMember(String key, String member) {
        String sql = "SELECT COUNT(*) FROM kv_store WHERE collection_key = :key AND sub_key = :member";
        Integer count = jdbc.queryForObject(sql, new MapSqlParameterSource()
                .addValue("key", key)
                .addValue("member", member), Integer.class);
        return count != null && count > 0;
    }

    // --- BASIC OPS & DELETE ---
    @Override
    public void put(String key, String value) {
        hPut(key, "_default_", value); // Use a reserved sub_key for simple strings
    }

    @Override
    public String get(String key) {
        return hGet(key, "_default_");
    }

    @Override
    public String hGet(String key, String field) {
        String sql = "SELECT value FROM kv_store WHERE collection_key = :key AND sub_key = :field";
        try {
            return jdbc.queryForObject(sql, new MapSqlParameterSource()
                    .addValue("key", key).addValue("field", field), String.class);
        } catch (Exception e) { return null; }
    }

    @Override
    public void delete(String key) {
        jdbc.update("DELETE FROM kv_store WHERE collection_key = :key", new MapSqlParameterSource("key", key));
    }
}