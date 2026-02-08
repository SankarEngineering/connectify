package com.sankar.core.dto;

import com.sankar.core.entity.User;
import com.sankar.core.entity.UserPreference;

public class UserDTOs {

    // Request DTOs
    public record UpdateProfileRequest(
            String displayName
    ) {}

    public record UpdatePreferencesRequest(
            Boolean darkMode,
            String language,
            String timezone,
            Boolean notificationsEnabled,
            Boolean emailNotifications
    ) {}

    public record SetUsernameRequest(
            String username
    ) {}

    // Response DTOs
    public record UserResponse(
            Long id,
            String email,
            String username,
            String displayName,
            String createdAt,
            boolean profileComplete
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getUsername(),
                    user.getDisplayName(),
                    user.getCreatedAt() != null ? user.getCreatedAt().toString() : null,
                    user.isProfileComplete()
            );
        }
    }

    public record UsernameAvailabilityResponse(
            String username,
            boolean available
    ) {}

    public record UserPreferenceResponse(
            Long id,
            Boolean darkMode,
            String language,
            String timezone,
            Boolean notificationsEnabled,
            Boolean emailNotifications
    ) {
        public static UserPreferenceResponse from(UserPreference pref) {
            return new UserPreferenceResponse(
                    pref.getId(),
                    pref.getDarkMode(),
                    pref.getLanguage(),
                    pref.getTimezone(),
                    pref.getNotificationsEnabled(),
                    pref.getEmailNotifications()
            );
        }
    }

    public record UserWithPreferencesResponse(
            UserResponse user,
            UserPreferenceResponse preferences
    ) {}
}

