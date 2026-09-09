package com.sankar.core.service;

import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.repository.AuthTokenJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.security.AuthRateLimiter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserJpaRepository userRepository;
    @Mock
    private AuthTokenJpaRepository authTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private EmailService emailService;
    @Mock
    private UserService userService;
    @Mock
    private AuthRateLimiter authRateLimiter;

    @InjectMocks
    private AuthService authService;

    private User savedUser;

    @BeforeEach
    void setUp() {
        when(authRateLimiter.tryAcquire(any(), anyInt(), any())).thenReturn(true);
        savedUser = User.builder()
                .id(1L)
                .email("ada@example.com")
                .displayName("Ada")
                .passwordHash("hashed")
                .authProvider("EMAIL")
                .emailVerified(false)
                .build();
    }

    @Test
    void signupPersistsUnverifiedUserAndQueuesVerificationEmail() {
        when(userRepository.existsByEmail("ada@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password1")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(1L);
            return user;
        });

        User result = authService.signup("ada@example.com", "password1", "Ada");

        assertThat(result.getEmailVerified()).isFalse();
        assertThat(result.getAuthProvider()).isEqualTo("EMAIL");
        verify(userService).createDefaultPreferences(any(User.class));
        verify(emailService).sendVerificationCode(eq("ada@example.com"), any(), eq("Ada"));
        verify(authTokenRepository).save(any(AuthToken.class));
    }

    @Test
    void signupRejectsDuplicateEmail() {
        when(userRepository.existsByEmail("ada@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.signup("ada@example.com", "password1", "Ada"))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.EMAIL_ALREADY_EXISTS.getCode());
    }

    @Test
    void loginRejectsUnverifiedEmail() {
        when(userRepository.findByEmail("ada@example.com")).thenReturn(Optional.of(savedUser));
        when(passwordEncoder.matches("password1", "hashed")).thenReturn(true);

        assertThatThrownBy(() -> authService.login("ada@example.com", "password1"))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.EMAIL_NOT_VERIFIED.getCode());
    }

    @Test
    void loginRejectsWrongPassword() {
        savedUser.setEmailVerified(true);
        when(userRepository.findByEmail("ada@example.com")).thenReturn(Optional.of(savedUser));
        when(passwordEncoder.matches("nope", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login("ada@example.com", "nope"))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.INVALID_CREDENTIALS.getCode());
    }

    @Test
    void verifyEmailMarksUserVerified() {
        AuthToken token = AuthToken.builder()
                .id(10L)
                .user(savedUser)
                .token("123456")
                .tokenType(AuthToken.TokenType.EMAIL_VERIFICATION)
                .expiresAt(OffsetDateTime.now().plusMinutes(10))
                .used(false)
                .build();

        when(userRepository.findByEmail("ada@example.com")).thenReturn(Optional.of(savedUser));
        when(authTokenRepository.findValidToken(eq("123456"), eq(AuthToken.TokenType.EMAIL_VERIFICATION), any()))
                .thenReturn(Optional.of(token));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User verified = authService.verifyEmail("ada@example.com", "123456");

        assertThat(verified.getEmailVerified()).isTrue();
        ArgumentCaptor<AuthToken> tokenCaptor = ArgumentCaptor.forClass(AuthToken.class);
        verify(authTokenRepository).save(tokenCaptor.capture());
        assertThat(tokenCaptor.getValue().getUsed()).isTrue();
    }
}
