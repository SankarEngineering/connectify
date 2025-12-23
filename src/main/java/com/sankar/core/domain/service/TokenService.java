package com.sankar.core.domain.service;

import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.ErrorCode;
import com.sankar.core.domain.port.input.TokenManagementUseCase;
import com.sankar.core.domain.port.output.JwtServicePort;
import com.sankar.core.domain.port.output.TokenManagementPort;

import java.time.LocalDateTime;

public class TokenService implements TokenManagementUseCase {

    private final TokenManagementPort tokenManagementPort;
    private final JwtServicePort jwtPort;

    public TokenService(TokenManagementPort tokenManagementPort, JwtServicePort jwtPort) {
        this.tokenManagementPort = tokenManagementPort;
        this.jwtPort = jwtPort;
    }

    @Override
    public UserLoginResponse refreshToken(String token) {
        try {
            String accessTokenByRefreshToken = jwtPort.getAccessTokenByRefreshToken(token);
            if (accessTokenByRefreshToken == null) {
                throw new CommonException(ErrorCode.INVALID_TOKEN);
            }
            LocalDateTime time = jwtPort.extractExpiration(accessTokenByRefreshToken);
            return new UserLoginResponse(accessTokenByRefreshToken, token, time);
        } catch (Exception e) {
            throw new CommonException(ErrorCode.INVALID_TOKEN);
        }
    }
}
