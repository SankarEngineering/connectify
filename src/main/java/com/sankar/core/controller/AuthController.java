package com.sankar.core.controller;

import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.AuthService;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

/**
 * Controller for email/password authentication endpoints.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Authentication", description = "Email/password authentication endpoints")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    // Request/Response DTOs
    public record SignupRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8) String password,
            @NotBlank @Size(min = 1, max = 100) String displayName
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record VerifyEmailRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 6) String code
    ) {}

    public record ResendCodeRequest(
            @NotBlank @Email String email
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 6) String code,
            @NotBlank @Size(min = 8) String newPassword
    ) {}

    public record AuthResponse(
            Long id,
            String email,
            String displayName,
            String username,
            boolean emailVerified,
            boolean profileComplete
    ) {
        public static AuthResponse from(User user) {
            return new AuthResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getDisplayName(),
                    user.getUsername(),
                    user.getEmailVerified(),
                    user.isProfileComplete()
            );
        }
    }

    public record MessageResponse(String message) {}

    @PostMapping("/signup")
    @Operation(summary = "Register a new user with email and password")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request) {
        User user = authService.signup(request.email(), request.password(), request.displayName());
        return ResponseEntity.status(HttpStatus.CREATED).body(AuthResponse.from(user));
    }

    @PostMapping("/login")
    @Operation(summary = "Login with email and password")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        User user = authService.login(request.email(), request.password());
        establishSession(httpRequest, user);
        return ResponseEntity.ok(AuthResponse.from(user));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify email with 6-digit code")
    public ResponseEntity<AuthResponse> verifyEmail(
            @Valid @RequestBody VerifyEmailRequest request,
            HttpServletRequest httpRequest) {
        User user = authService.verifyEmail(request.email(), request.code());
        // Verification proves ownership of the email, so sign the user in right away
        establishSession(httpRequest, user);
        return ResponseEntity.ok(AuthResponse.from(user));
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently signed-in user, or 401 if there is no session")
    public ResponseEntity<AuthResponse> me(HttpServletRequest httpRequest) {
        HttpSession session = httpRequest.getSession(false);
        Long userId = session != null ? (Long) session.getAttribute("userId") : null;
        if (userId == null) {
            throw new CommonException(ErrorCode.NOT_AUTHENTICATED);
        }
        User user = userService.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.NOT_AUTHENTICATED));
        return ResponseEntity.ok(AuthResponse.from(user));
    }

    @PostMapping("/logout")
    @Operation(summary = "Invalidate the current session")
    public ResponseEntity<Void> logout(HttpServletRequest httpRequest) {
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/resend-verification")
    @Operation(summary = "Resend email verification code")
    public ResponseEntity<MessageResponse> resendVerification(@Valid @RequestBody ResendCodeRequest request) {
        authService.resendVerificationCode(request.email());
        return ResponseEntity.ok(new MessageResponse("Verification code sent to your email"));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request password reset code")
    public ResponseEntity<MessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request.email());
        // Always return success to not reveal if email exists
        return ResponseEntity.ok(new MessageResponse("If an account exists with this email, a reset code has been sent"));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password with code")
    public ResponseEntity<AuthResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        User user = authService.resetPassword(request.email(), request.code(), request.newPassword());
        return ResponseEntity.ok(AuthResponse.from(user));
    }

    /**
     * Rotate the session id (fixation protection) and bind the user to it.
     * SessionAuthenticationFilter turns these attributes into an Authentication on later requests.
     */
    private void establishSession(HttpServletRequest httpRequest, User user) {
        HttpSession existing = httpRequest.getSession(false);
        if (existing != null) {
            httpRequest.changeSessionId();
        }
        HttpSession session = httpRequest.getSession(true);
        session.setAttribute("userId", user.getId());
        session.setAttribute("userEmail", user.getEmail());
    }
}
