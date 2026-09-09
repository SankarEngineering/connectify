package com.sankar.core.controller;

import com.sankar.core.dto.UserDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.UserPreference;
import com.sankar.core.service.CurrentUserService;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
@Tag(name = "User", description = "User profile and preferences endpoints")
public class UserController {

    private final UserService userService;
    private final CurrentUserService currentUserService;

    @GetMapping("/me")
    @Operation(summary = "Get current user with preferences")
    public ResponseEntity<UserWithPreferencesResponse> getUser() {
        User user = currentUserService.requireUser();
        UserPreference preferences = userService.getPreferences(user.getId());

        return ResponseEntity.ok(new UserWithPreferencesResponse(
                UserResponse.from(user),
                UserPreferenceResponse.from(preferences)
        ));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update user profile")
    public ResponseEntity<UserResponse> updateProfile(
            @RequestBody UpdateProfileRequest request) {
        User currentUser = currentUserService.requireUser();
        User updatedUser = userService.updateProfile(currentUser.getId(), request.displayName());
        return ResponseEntity.ok(UserResponse.from(updatedUser));
    }

    @GetMapping("/preferences")
    @Operation(summary = "Get user preferences")
    public ResponseEntity<UserPreferenceResponse> getPreferences() {
        User currentUser = currentUserService.requireUser();
        UserPreference preferences = userService.getPreferences(currentUser.getId());
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Update user preferences")
    public ResponseEntity<UserPreferenceResponse> updatePreferences(
            @RequestBody UpdatePreferencesRequest request) {
        User currentUser = currentUserService.requireUser();
        UserPreference preferences = userService.updatePreferences(currentUser.getId(), request);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/preferences/dark-mode")
    @Operation(summary = "Toggle dark mode")
    public ResponseEntity<UserPreferenceResponse> setDarkMode(
            @RequestParam boolean enabled) {
        User currentUser = currentUserService.requireUser();
        UserPreference preferences = userService.setDarkMode(currentUser.getId(), enabled);
        return ResponseEntity.ok(UserPreferenceResponse.from(preferences));
    }

    @PutMapping("/username")
    @Operation(summary = "Set username for current user")
    public ResponseEntity<UserResponse> setUsername(
            @RequestBody SetUsernameRequest request) {
        User currentUser = currentUserService.requireUser();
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
}
