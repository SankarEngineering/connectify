package com.sankar.core.controller;

import com.sankar.core.dto.UserDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.UserPreference;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
@Tag(name = "User", description = "User profile and preferences endpoints")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(summary = "Get current user with preferences")
    public ResponseEntity<UserWithPreferencesResponse> getUser(
            HttpSession session) {
        User user = getCurrentUserFromContext(session);
        UserPreference preferences = userService.getPreferences(user.getId());

        return ResponseEntity.ok(new UserWithPreferencesResponse(
                UserResponse.from(user),
                UserPreferenceResponse.from(preferences)
        ));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update user profile")
    public ResponseEntity<UserResponse> updateProfile(
            @RequestBody UpdateProfileRequest request,
            HttpSession session) {
        User currentUser = getCurrentUserFromContext(session);
        User updatedUser = userService.updateProfile(currentUser.getId(), request.displayName());
        return ResponseEntity.ok(UserResponse.from(updatedUser));
    }

    @GetMapping("/preferences")
    @Operation(summary = "Get user preferences")
    public ResponseEntity<UserPreferenceResponse> getPreferences(
            HttpSession session) {
        User currentUser = getCurrentUserFromContext(session);
        UserPreference preferences = userService.getPreferences(currentUser.getId());
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Update user preferences")
    public ResponseEntity<UserPreferenceResponse> updatePreferences(
            @RequestBody UpdatePreferencesRequest request,
            HttpSession session) {
        User currentUser = getCurrentUserFromContext(session);
        UserPreference preferences = userService.updatePreferences(currentUser.getId(), request);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences/dark-mode")
    @Operation(summary = "Toggle dark mode")
    public ResponseEntity<UserPreferenceResponse> setDarkMode(
            @RequestParam boolean enabled,
            HttpSession session) {
        User currentUser = getCurrentUserFromContext(session);
        UserPreference preferences = userService.setDarkMode(currentUser.getId(), enabled);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/username")
    @Operation(summary = "Set username for current user")
    public ResponseEntity<UserResponse> setUsername(
            @RequestBody SetUsernameRequest request,
            HttpSession session) {
        User currentUser = getCurrentUserFromContext(session);
        User updatedUser = userService.setUsername(currentUser.getId(), request.username());
        return ResponseEntity.ok(UserResponse.from(updatedUser));
    }

    @GetMapping("/username/available")
    @Operation(summary = "Check if username is available")
    public ResponseEntity<UsernameAvailabilityResponse> checkUsernameAvailability(
            @RequestParam String username) {
        boolean available = userService.isUsernameAvailable(username);
        return ResponseEntity.ok(new UsernameAvailabilityResponse(username, available));
    }

    /**
     * Get current user from Security Context.
     * Works for both OAuth2 and session-based authentication.
     */
    private User getCurrentUserFromContext(HttpSession session) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        // Check if authenticated
        if (auth == null || !auth.isAuthenticated()) {
            throw new CommonException(ErrorCode.USER_NOT_EXIST);
        }

        // Try OAuth2 authentication
        if (auth.getPrincipal() instanceof OAuth2User oauth2User) {
            String name = oauth2User.getAttribute("name");
            String email = oauth2User.getAttribute("email");
            String oauthId = oauth2User.getName();
            return userService.createUserIfNotExist(name, email, null, oauthId);
        }

        // Try session-based authentication (look at principal which could be userId)
        Object principal = auth.getPrincipal();
        if (principal instanceof Long userId) {
            return userService.findById(userId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        // Fallback: try session attribute
        Long userId = (Long) session.getAttribute("userId");
        if (userId != null) {
            return userService.findById(userId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        throw new CommonException(ErrorCode.USER_NOT_EXIST);
    }
}
