package com.sankar.core.domain.dto.response;

import java.time.LocalDateTime;

public record UserLoginResponse(String authToken, String refreshToken, LocalDateTime expiresAt) {
}
