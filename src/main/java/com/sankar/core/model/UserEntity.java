package com.sankar.core.model;

import com.sankar.core.util.JsonUtils;

import java.time.LocalDateTime;


public record UserEntity(
        Long id,
        String displayName,
        String email,
        String oauthId,
        LocalDateTime created_at){

    public static UserEntity fromJson(String json) {
        return JsonUtils.fromJson(json, UserEntity.class);
    }

    public String toJson() {
        return JsonUtils.toJson(this);
    }
}
