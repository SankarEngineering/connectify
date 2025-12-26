package com.sankar.core.adapter.output.service.redis;

import java.util.Map;
import java.util.Set;

public interface KeyValueStore {
    boolean sIsMember(String key, String member);

    // Basic String Ops
    void put(String key, String value);
    String get(String key);

    // Hash Ops (Map)
    void hPut(String key, String field, String value);
    String hGet(String key, String field);
    Map<String, String> hGetAll(String key);

    // Set Ops
    void sAdd(String key, String member);
    void sRemove(String key, String member);
    Set<String> sMembers(String key);

    void delete(String key);
}