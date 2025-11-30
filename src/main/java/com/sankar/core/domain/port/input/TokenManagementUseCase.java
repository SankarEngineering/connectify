package com.sankar.core.domain.port.input;


import com.sankar.core.domain.dto.response.UserLoginResponse;

public interface TokenManagementUseCase {
    UserLoginResponse refreshToken(String token);
}
