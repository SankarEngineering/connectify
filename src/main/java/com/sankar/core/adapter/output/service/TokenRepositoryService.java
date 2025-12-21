package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.TokenEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.repository.JpaTokenRepository;
import com.sankar.core.domain.port.output.TokenManagementPort;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class TokenRepositoryService implements TokenManagementPort {

    @Autowired
    UserManagementRepositoryService userManagementRepositoryService;

    @Autowired
    JpaTokenRepository tokenRepository;

    @Override
    public void storeToken(String email, String token, LocalDateTime expiresAt) {
        UserEntity user = userManagementRepositoryService.getUserByEmail(email);
        TokenEntity tokenByEmail = tokenRepository.getTokenByEmail(email);
        if (tokenByEmail == null) {
            TokenEntity tokenEntity = new TokenEntity();
            tokenEntity.setToken(token);
            tokenEntity.setUser(user);
            tokenEntity.setExpiresAt(expiresAt);
            tokenEntity.setRevoked(false);
            tokenRepository.save(tokenEntity);
        } else {
            tokenByEmail.setToken(token);
            tokenByEmail.setUser(user);
            tokenByEmail.setExpiresAt(expiresAt);
            tokenByEmail.setRevoked(false);
            tokenRepository.save(tokenByEmail);
        }

    }

    @Override
    public String getTokenByUserEmail(String email) {
        TokenEntity tokenEntity = tokenRepository.getTokenByEmail(email);
        return tokenEntity != null ? tokenEntity.getToken() : null;
    }
}
