package com.sankar.core.domain.service;

import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.adapter.util.UserUtil;
import com.sankar.core.domain.dto.TokenStatus;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserInfoResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.ErrorCode;
import com.sankar.core.domain.port.input.UserManagementUseCase;
import com.sankar.core.domain.port.output.EmailPort;
import com.sankar.core.domain.port.output.JwtServicePort;
import com.sankar.core.domain.port.output.TokenManagementPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import jakarta.transaction.Transactional;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Base64;
import java.util.Random;
import java.util.logging.Logger;

public class UserManagementService implements UserManagementUseCase {

    public static final String SHA_256 = "PBKDF2WithHmacSHA256";
    private static final Logger logger = Logger.getLogger(UserManagementService.class.getName());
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
        byte[] testHash;
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance(SHA_256);
            testHash = skf.generateSecret(spec).getEncoded();
        } catch (NoSuchAlgorithmException | InvalidKeySpecException e) {
            logger.severe("Error while verifying password: " + e.getMessage());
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

    @Override
    public UserCreationResponse createUser(UserDtoRequest.UserCreationRequest userCreationRequest) {
        String email = userCreationRequest.getEmail();
        boolean isEmailExist = managementPort.isEmailExist(email);
        if (isEmailExist) {
            throw new CommonException(ErrorCode.USER_ALREADY_EXISTS);
        }
        String password = hashPassword(userCreationRequest.getPassword());
        userCreationRequest.setPassword(password);
        Random random = new Random();
        int randomSixDigit = 100000 + random.nextInt(900000);
        UserCreationResponse userCreationResponse = managementPort.saveUser(userCreationRequest, randomSixDigit);
        String userName = userCreationResponse.firstName() + " " + userCreationResponse.lastName();
        emailPort.sendUserCreationEmail(userCreationResponse.email(), userName, randomSixDigit);
        return userCreationResponse;
    }

    @Override
    public void resendVerificationCode(String email){
        UserEntity currentUser = managementPort.getUserByEmail(email);
        if(currentUser.isActive()){
            return;
        }
        Random random = new Random();
        int randomSixDigit = 100000 + random.nextInt(900000);
        currentUser.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        currentUser.setVerifyToken(String.valueOf(randomSixDigit));
        managementPort.saveUser(currentUser);
        emailPort.sendUserCreationEmail(currentUser.getEmail(), currentUser.getUserName(), randomSixDigit);
    }


    @Override
    public TokenStatus verifyOtp(String otp, String email) {
        UserEntity user = managementPort.getUserByEmail(email);
        LocalDateTime expiresAt = user.getExpiresAt();
        if (expiresAt.isAfter(LocalDateTime.now())) {
            if (user.getVerifyToken().equals(otp)) {
                managementPort.setUserActive(user);
                return TokenStatus.SUCCESS;
            }
            return TokenStatus.NOT_MATCHED;
        }
        return TokenStatus.EXPIRED;
    }


    @Override
    public TokenStatus forgetPasswordOtpVerification(String otp, String email, String password) {
        UserEntity user = managementPort.getUserByEmail(email);
        LocalDateTime expiresAt = user.getExpiresAt();
        if (expiresAt.isAfter(LocalDateTime.now())) {
            if (user.getVerifyToken().equals(otp)) {
                String hashPassword = hashPassword(password);
                managementPort.resetPassword(user, hashPassword);
                return TokenStatus.SUCCESS;
            }
            return TokenStatus.NOT_MATCHED;
        }
        return TokenStatus.EXPIRED;
    }

    @Override
    public Boolean resetPassword(String password, String currentPassword) {
        UserEntity currentUser = SecurityUtil.getCurrentUser();
        String passwordHash = currentUser.getPassword_hash();
        boolean passwordMatched = verifyPassword(password, passwordHash);
        if (passwordMatched) {
            String currentHash = hashPassword(currentPassword);
            managementPort.resetPassword(currentUser, currentHash);
            return true;
        }
        return false;
    }

    @Override
    public void forgetPasswordRequest(String email){
        UserEntity user = managementPort.getUserByEmail(email);
        Random random = new Random();
        int randomSixDigit = 100000 + random.nextInt(900000);
        user.setVerifyToken(String.valueOf(randomSixDigit));
        String userName = user.getFirstName() + " " + user.getLastName();
        emailPort.sendResetPasswordEmail(email, userName, randomSixDigit);
    }

    @Transactional(dontRollbackOn = CommonException.class)
    @Override
    public UserLoginResponse login(UserDtoRequest.UserLoginRequest userLoginRequest) {
        String email = userLoginRequest.email();
        String password = userLoginRequest.password();
        UserEntity userEntity = managementPort.getUserByEmail(email);
        if(!userEntity.isActive()){
            int randomOtp = UserUtil.getRandomOtp();
            if(!userEntity.getExpiresAt().isAfter(LocalDateTime.now())){
                emailPort.sendUserCreationEmail(email,userEntity.getUserName(), randomOtp);
            }
            userEntity.setExpiresAt(LocalDateTime.now().plusMinutes(2));
            userEntity.setVerifyToken(String.valueOf(randomOtp));
            managementPort.saveUser(userEntity);
            throw new CommonException(ErrorCode.USER_IS_NOT_ACTIVE);
        }
        if (userEntity == null) {
            throw new CommonException(ErrorCode.USER_NOT_EXIST);
        }
        if (verifyPassword(password, userEntity.getPassword_hash())) {
            UserLoginResponse tokens = jwtPort.getTokens(email);
            tokenManagementPort.storeToken(email, tokens.refreshToken(), tokens.expiresAt());
            return tokens;
        } else {
            throw new CommonException(ErrorCode.WRONG_EMAIL_PASSWORD);
        }
    }

    @Override
    public UserInfoResponse getUserInfo() {
        OrganizationUserEntity currentOrganization = SecurityUtil.getCurrentOrganizationUser();
        UserInfoResponse userInfoResponse = new UserInfoResponse();
        if(currentOrganization!=null) {
            UserCreationResponse userEntity = UserUtil.toUserEntity(currentOrganization.getUser());
            userInfoResponse.setUser(userEntity);
            userInfoResponse.setOrgId(currentOrganization.getId());
            userInfoResponse.setOrgName(currentOrganization.getOrganization().getName());
            userInfoResponse.setOrgType(currentOrganization.getOrganization().getType());
            userInfoResponse.setRole(currentOrganization.getRole());
        }else{
            userInfoResponse.setUser(UserUtil.toUserEntity(SecurityUtil.getCurrentUser()));
        }
        return userInfoResponse;
    }

}
