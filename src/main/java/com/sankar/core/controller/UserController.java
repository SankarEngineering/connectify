package com.sankar.core.controller;

import com.sankar.core.dto.UserDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.UserPreference;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
    public ResponseEntity<UserWithPreferencesResponse> getUser(@AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) {
            throw new CommonException(ErrorCode.USER_NOT_EXIST);
        }

        String name = principal.getAttribute("name");
        String email = principal.getAttribute("email");
        String oauthId = principal.getName();

        // Don't auto-set username from OAuth - user must choose their own username
        User user = userService.createUserIfNotExist(name, email, null, oauthId);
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
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        User updatedUser = userService.updateProfile(currentUser.getId(), request.displayName());
        return ResponseEntity.ok(UserResponse.from(updatedUser));
    }

    @GetMapping("/preferences")
    @Operation(summary = "Get user preferences")
    public ResponseEntity<UserPreferenceResponse> getPreferences(
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        UserPreference preferences = userService.getPreferences(currentUser.getId());
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Update user preferences")
    public ResponseEntity<UserPreferenceResponse> updatePreferences(
            @RequestBody UpdatePreferencesRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        UserPreference preferences = userService.updatePreferences(currentUser.getId(), request);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences/dark-mode")
    @Operation(summary = "Toggle dark mode")
    public ResponseEntity<UserPreferenceResponse> setDarkMode(
            @RequestParam boolean enabled,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        UserPreference preferences = userService.setDarkMode(currentUser.getId(), enabled);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/username")
    @Operation(summary = "Set username for current user")
    public ResponseEntity<UserResponse> setUsername(
            @RequestBody SetUsernameRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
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

    private User getCurrentUser(OAuth2User principal) {
        if (principal == null) {
            throw new CommonException(ErrorCode.USER_NOT_EXIST);
        }
        // Create user if not exists (handles race conditions and ensures user always exists)
        String name = principal.getAttribute("name");
        String email = principal.getAttribute("email");
        String oauthId = principal.getName();
        return userService.createUserIfNotExist(name, email, null, oauthId);
    }
}
