package com.sankar.core.model;

public class UserDTO {
    public record UserResponse(
            String id,
            String email,
            String displayName
    ) {
    }
}
