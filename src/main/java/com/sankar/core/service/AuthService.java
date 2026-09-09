package com.sankar.core.service;

import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.repository.AuthTokenJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.security.AuthRateLimiter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Optional;

/**
 * Service for authentication operations (signup, login, verification, password reset).
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class AuthService {

    private final UserJpaRepository userRepository;
    private final AuthTokenJpaRepository authTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final UserService userService;
    private final AuthRateLimiter authRateLimiter;

    private static final int VERIFICATION_CODE_LENGTH = 6;
    private static final int TOKEN_EXPIRY_MINUTES = 15;

    /**
     * Register a new user with email and password.
     */
    @Transactional
    public User signup(String email, String password, String displayName) {
        throttle("signup:" + email.toLowerCase(), 5);

        if (userRepository.existsByEmail(email)) {
            throw new CommonException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        // Validate password
        validatePassword(password);

        // Create user
        User user = User.builder()
                .email(email)
                .displayName(displayName)
                .passwordHash(passwordEncoder.encode(password))
                .authProvider("EMAIL")
                .emailVerified(false)
                .build();

        user = userRepository.save(user);

        // Create default preferences
        userService.createDefaultPreferences(user);

        // Generate and send verification code
        String code = generateVerificationCode();
        createAuthToken(user, code, AuthToken.TokenType.EMAIL_VERIFICATION);
        emailService.sendVerificationCode(email, code, displayName);

        log.info("User registered: {}", email);
        return user;
    }

    /**
     * Verify email with code.
     */
    @Transactional
    public User verifyEmail(String email, String code) {
        throttle("verify:" + email.toLowerCase(), 10);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        if (user.getEmailVerified()) {
            throw new CommonException(ErrorCode.EMAIL_ALREADY_VERIFIED);
        }

        AuthToken token = authTokenRepository.findValidToken(
                code, AuthToken.TokenType.EMAIL_VERIFICATION, OffsetDateTime.now())
                .orElseThrow(() -> new CommonException(ErrorCode.INVALID_VERIFICATION_CODE));

        if (!token.getUser().getId().equals(user.getId())) {
            throw new CommonException(ErrorCode.INVALID_VERIFICATION_CODE);
        }

        // Mark token as used
        token.setUsed(true);
        authTokenRepository.save(token);

        // Mark email as verified
        user.setEmailVerified(true);
        user = userRepository.save(user);

        log.info("Email verified for user: {}", email);
        return user;
    }

    /**
     * Resend verification code.
     */
    @Transactional
    public void resendVerificationCode(String email) {
        throttle("resend:" + email.toLowerCase(), 5);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        if (user.getEmailVerified()) {
            throw new CommonException(ErrorCode.EMAIL_ALREADY_VERIFIED);
        }

        // Delete existing verification tokens
        authTokenRepository.deleteByUserIdAndTokenType(user.getId(), AuthToken.TokenType.EMAIL_VERIFICATION);

        // Generate new code
        String code = generateVerificationCode();
        createAuthToken(user, code, AuthToken.TokenType.EMAIL_VERIFICATION);
        emailService.sendVerificationCode(email, code, user.getDisplayName());

        log.info("Verification code resent to: {}", email);
    }

    /**
     * Authenticate user with email and password.
     */
    @Transactional(readOnly = true)
    public User login(String email, String password) {
        throttle("login:" + email.toLowerCase(), 10);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CommonException(ErrorCode.INVALID_CREDENTIALS));

        // Check if user uses email auth
        if (!user.isEmailAuthUser()) {
            throw new CommonException(ErrorCode.USE_OAUTH_LOGIN);
        }

        // Check password
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new CommonException(ErrorCode.INVALID_CREDENTIALS);
        }

        // Check if email is verified
        if (!user.getEmailVerified()) {
            throw new CommonException(ErrorCode.EMAIL_NOT_VERIFIED);
        }

        log.info("User logged in: {}", email);
        return user;
    }

    /**
     * Request password reset.
     */
    @Transactional
    public void forgotPassword(String email) {
        throttle("forgot:" + email.toLowerCase(), 5);
        Optional<User> userOpt = userRepository.findByEmail(email);
        
        if (userOpt.isEmpty()) {
            // Don't reveal if email exists
            log.info("Password reset requested for non-existent email: {}", email);
            return;
        }

        User user = userOpt.get();

        // Only allow password reset for email auth users
        if (!user.isEmailAuthUser()) {
            log.info("Password reset requested for OAuth user: {}", email);
            return;
        }

        // Delete existing reset tokens
        authTokenRepository.deleteByUserIdAndTokenType(user.getId(), AuthToken.TokenType.PASSWORD_RESET);

        // Generate reset code
        String code = generateVerificationCode();
        createAuthToken(user, code, AuthToken.TokenType.PASSWORD_RESET);
        emailService.sendPasswordResetCode(email, code, user.getDisplayName());

        log.info("Password reset code sent to: {}", email);
    }

    /**
     * Reset password with code.
     */
    @Transactional
    public User resetPassword(String email, String code, String newPassword) {
        throttle("reset:" + email.toLowerCase(), 10);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        if (!user.isEmailAuthUser()) {
            throw new CommonException(ErrorCode.USE_OAUTH_LOGIN);
        }

        AuthToken token = authTokenRepository.findValidToken(
                code, AuthToken.TokenType.PASSWORD_RESET, OffsetDateTime.now())
                .orElseThrow(() -> new CommonException(ErrorCode.INVALID_RESET_CODE));

        if (!token.getUser().getId().equals(user.getId())) {
            throw new CommonException(ErrorCode.INVALID_RESET_CODE);
        }

        // Validate new password
        validatePassword(newPassword);

        // Mark token as used
        token.setUsed(true);
        authTokenRepository.save(token);

        // Update password
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user = userRepository.save(user);

        log.info("Password reset for user: {}", email);
        return user;
    }

    /**
     * Generate a random 6-digit verification code.
     */
    private String generateVerificationCode() {
        SecureRandom random = new SecureRandom();
        int code = 100000 + random.nextInt(900000); // 6-digit code
        return String.valueOf(code);
    }

    /**
     * Create an auth token for a user.
     */
    private void createAuthToken(User user, String code, AuthToken.TokenType tokenType) {
        AuthToken token = AuthToken.builder()
                .user(user)
                .token(code)
                .tokenType(tokenType)
                .expiresAt(OffsetDateTime.now().plusMinutes(TOKEN_EXPIRY_MINUTES))
                .build();
        authTokenRepository.save(token);
    }

    private void throttle(String key, int maxAttempts) {
        if (!authRateLimiter.tryAcquire(key, maxAttempts, Duration.ofMinutes(15))) {
            throw new CommonException(ErrorCode.RATE_LIMITED);
        }
    }

    /**
     * Validate password requirements.
     */
    private void validatePassword(String password) {
        if (password == null || password.length() < 8) {
            throw new CommonException(ErrorCode.WEAK_PASSWORD);
        }
        // Add more password requirements as needed
    }

    /**
     * Find user by email.
     */
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }
}

