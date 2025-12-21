package com.sankar.core.domain.dto.request;

public record AddUserRequest(String email, String firstName, String lastName, String password) {
}
