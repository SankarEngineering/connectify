package com.sankar.core.domain.port.output;

import com.sankar.core.domain.dto.response.UserLoginResponse;

public interface JwtServicePort {
    UserLoginResponse getTokens(String email);
}
