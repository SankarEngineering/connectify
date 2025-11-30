package com.sankar.core.domain.port.output;

import com.sankar.core.domain.dto.response.UserLoginResponse;

import java.time.LocalDateTime;

public interface JwtServicePort {
    LocalDateTime extractExpiration(String token);

    UserLoginResponse getTokens(String email);

    boolean isValidRefreshToken(String token);

    String getAccessTokenByRefreshToken(String token);
}
