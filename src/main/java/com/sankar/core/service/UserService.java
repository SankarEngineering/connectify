package com.sankar.core.service;

import com.sankar.core.dto.UserDTOs.UpdatePreferencesRequest;
import com.sankar.core.entity.User;
import com.sankar.core.entity.UserPreference;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.UserPreferenceJpaRepository;
import com.sankar.core.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserJpaRepository userJpaRepository;
    private final UserPreferenceJpaRepository preferenceRepository;

    @Transactional
    public User createUserIfNotExist(String displayName, String email, String username, String oauthId) {
        // First try to find by oauthId (more reliable than email for OAuth providers)
        Optional<User> existingUser = userJpaRepository.findByOauthId(oauthId);
        if (existingUser.isPresent()) {
            return existingUser.get();
        }

        // Fallback to email lookup if oauthId not found (for backwards compatibility)
        if (email != null) {
            existingUser = userJpaRepository.findByEmail(email);
            if (existingUser.isPresent()) {
                return existingUser.get();
            }
        }

        // Username is always null on creation - user must set it themselves
        User newUser = User.builder()
                .displayName(displayName != null && !displayName.isBlank() ? displayName : "User")
                .email(email)
                .username(null)
                .oauthId(oauthId)
                .authProvider("OAUTH")
                .emailVerified(true)
                .build();

        User savedUser = userJpaRepository.save(newUser);

        // Create default preferences for new user
        createDefaultPreferences(savedUser);

        return savedUser;
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findUserByEmail(email);
    }

    public Optional<User> findByOauthId(String oauthId) {
        return userRepository.findByOauthId(oauthId);
    }

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    @Transactional
    public User updateProfile(Long userId, String displayName) {
        User user = userJpaRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }

        return userJpaRepository.save(user);
    }

    @Transactional
    public User setUsername(Long userId, String username) {
        if (username == null || username.isBlank()) {
            throw new CommonException(ErrorCode.INVALID_USERNAME);
        }

        // Validate username format (alphanumeric, underscores, 3-50 chars)
        if (!username.matches("^[a-zA-Z0-9_]{3,50}$")) {
            throw new CommonException(ErrorCode.INVALID_USERNAME);
        }

        // Check if username is already taken
        if (userJpaRepository.existsByUsername(username)) {
            throw new CommonException(ErrorCode.USERNAME_ALREADY_EXISTS);
        }

        User user = userJpaRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        user.setUsername(username);
        return userJpaRepository.save(user);
    }

    public boolean isUsernameAvailable(String username) {
        if (username == null || username.isBlank()) {
            return false;
        }
        return !userJpaRepository.existsByUsername(username);
    }

    public Optional<User> findByUsername(String username) {
        return userJpaRepository.findByUsername(username);
    }

    // Preference methods
    public UserPreference getPreferences(Long userId) {
        return preferenceRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User user = userJpaRepository.findById(userId)
                            .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
                    return createDefaultPreferences(user);
                });
    }

    @Transactional
    public UserPreference updatePreferences(Long userId, UpdatePreferencesRequest request) {
        UserPreference preferences = getPreferences(userId);

        if (request.darkMode() != null) {
            preferences.setDarkMode(request.darkMode());
        }
        if (request.language() != null) {
            preferences.setLanguage(request.language());
        }
        if (request.timezone() != null) {
            preferences.setTimezone(request.timezone());
        }
        if (request.notificationsEnabled() != null) {
            preferences.setNotificationsEnabled(request.notificationsEnabled());
        }
        if (request.emailNotifications() != null) {
            preferences.setEmailNotifications(request.emailNotifications());
        }

        return preferenceRepository.save(preferences);
    }

    @Transactional
    public UserPreference setDarkMode(Long userId, boolean darkMode) {
        UserPreference preferences = getPreferences(userId);
        preferences.setDarkMode(darkMode);
        return preferenceRepository.save(preferences);
    }

    public UserPreference createDefaultPreferences(User user) {
        UserPreference preferences = UserPreference.builder()
                .user(user)
                .darkMode(false)
                .language("en")
                .timezone("UTC")
                .notificationsEnabled(true)
                .emailNotifications(true)
                .build();

        return preferenceRepository.save(preferences);
    }
}
