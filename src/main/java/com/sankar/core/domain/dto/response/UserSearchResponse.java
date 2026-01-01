package com.sankar.core.domain.dto.response;

public record UserSearchResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        boolean isOnline

) {
}
