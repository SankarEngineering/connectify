package com.sankar.core.service;

import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

/**
 * Resolves the signed-in user from session-based or OAuth2 authentication.
 * Org, channel, and message APIs should call {@link #requireVerifiedUser()}.
 */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserService userService;

    /**
     * Current user, or {@link ErrorCode#NOT_AUTHENTICATED} if there is no session.
     */
    public User requireUser() {
        return requireUser(null);
    }

    public User requireUser(HttpSession session) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth != null && auth.isAuthenticated()) {
            if (auth.getPrincipal() instanceof OAuth2User oauth2User) {
                String name = firstNonBlank(oauth2User.getAttribute("name"), oauth2User.getAttribute("login"));
                String email = oauth2User.getAttribute("email");
                String oauthId = oauth2User.getName();
                return userService.createUserIfNotExist(name, email, null, oauthId);
            }
            if (auth.getPrincipal() instanceof Long userId) {
                return userService.findById(userId)
                        .orElseThrow(() -> new CommonException(ErrorCode.NOT_AUTHENTICATED));
            }
        }

        if (session != null) {
            Long userId = (Long) session.getAttribute("userId");
            if (userId != null) {
                return userService.findById(userId)
                        .orElseThrow(() -> new CommonException(ErrorCode.NOT_AUTHENTICATED));
            }
        }

        throw new CommonException(ErrorCode.NOT_AUTHENTICATED);
    }

    /**
     * Current user who may use org/channel/message APIs.
     * Email/password users must have verified their address; OAuth users are treated as verified.
     */
    public User requireVerifiedUser() {
        return requireVerifiedUser(null);
    }

    public User requireVerifiedUser(HttpSession session) {
        User user = requireUser(session);
        if (user.isEmailAuthUser() && !Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new CommonException(ErrorCode.EMAIL_NOT_VERIFIED);
        }
        return user;
    }

    private static String firstNonBlank(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary;
        }
        return fallback;
    }
}
