package com.sankar.core.domain.service;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.request.UserLoginRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.Exceptions;
import com.sankar.core.domain.port.input.UserManagementUseCase;
import com.sankar.core.domain.port.output.EmailPort;
import com.sankar.core.domain.port.output.JwtServicePort;
import com.sankar.core.domain.port.output.TokenManagementPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.util.Arrays;
import java.util.Base64;

@Service
@Slf4j
public class UserManagementService implements UserManagementUseCase {

    public static final String SHA_256 = "PBKDF2WithHmacSHA256";
    private final UserManagementPort managementPort;
    private final EmailPort emailPort;
    private final JwtServicePort jwtPort;
    private final TokenManagementPort tokenManagementPort;


    public UserManagementService(UserManagementPort managementPort, EmailPort emailPort, JwtServicePort jwtPort, TokenManagementPort tokenManagementPort) {
        this.managementPort = managementPort;
        this.emailPort = emailPort;
        this.jwtPort = jwtPort;
        this.tokenManagementPort = tokenManagementPort;
    }

    @Override
    public UserCreationResponse createUser(UserCreationRequest userCreationRequest) {
        String email = userCreationRequest.getEmail();
        boolean isEmailExist = managementPort.isEmailExist(email);
        if (isEmailExist) {
            throw new CommonException(Exceptions.USER_ALREADY_EXISTS);
        }
        String password = hashPassword(userCreationRequest.getPassword());
        userCreationRequest.setPassword(password);
        UserCreationResponse userCreationResponse = managementPort.saveUser(userCreationRequest);
        emailPort.sendUserCreationEmail(userCreationResponse.email());
        return userCreationResponse;
    }

    @Override
    public UserLoginResponse login(UserLoginRequest userLoginRequest) {
        String email = userLoginRequest.email();
        String password = userLoginRequest.password();
        String passwordByEmail = managementPort.getPasswordByEmail(email);

        if (passwordByEmail == null) {
            throw new CommonException(Exceptions.USER_NOT_EXIST);
        }
        if (verifyPassword(password, passwordByEmail)) {
            String previousToken = tokenManagementPort.getTokenByUserEmail(email);
            UserLoginResponse tokens = jwtPort.getTokens(email);
            tokenManagementPort.storeToken(email, tokens.refreshToken(),tokens.expiresAt());
            return tokens;
        } else {
            throw new CommonException(Exceptions.WRONG_EMAIL_PASSWORD);
        }
    }


    public static boolean verifyPassword(String password, String stored) {
        String[] parts = stored.split(":");
        byte[] salt = Base64.getDecoder().decode(parts[0]);
        byte[] hash = Base64.getDecoder().decode(parts[1]);
        PBEKeySpec spec = new PBEKeySpec(
                password.toCharArray(),
                salt,
                65536,
                hash.length * 8
        );
        byte[] testHash = null;
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance(SHA_256);
            testHash = skf.generateSecret(spec).getEncoded();
        } catch (NoSuchAlgorithmException | InvalidKeySpecException e) {
            log.error("Error while verifying password ", e);
            return false;
        }
        return Arrays.equals(hash, testHash);
    }

    public static String hashPassword(String password) {
        SecureRandom random = new SecureRandom();
        byte[] salt = new byte[16];
        random.nextBytes(salt);
        PBEKeySpec spec = new PBEKeySpec(
                password.toCharArray(),
                salt,
                65536, // iterations
                256    // key length
        );
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance(SHA_256);
            byte[] hash = skf.generateSecret(spec).getEncoded();
            return Base64.getEncoder().encodeToString(salt) + ":" +
                    Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException | InvalidKeySpecException e) {
            throw new RuntimeException(e);
        }
    }

}
