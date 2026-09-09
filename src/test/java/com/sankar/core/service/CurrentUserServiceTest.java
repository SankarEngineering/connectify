package com.sankar.core.service;

import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CurrentUserServiceTest {

    @Mock
    private UserService userService;

    @InjectMocks
    private CurrentUserService currentUserService;

    @Test
    void oauthPrincipalCountsAsLoggedIn() {
        OAuth2User oauth2User = new DefaultOAuth2User(
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Map.of("login", "octocat", "name", "The Octocat", "email", "octocat@github.com"),
                "login");
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(oauth2User, null, List.of()));
        User stored = User.builder()
                .id(9L)
                .email("octocat@github.com")
                .displayName("The Octocat")
                .authProvider("OAUTH")
                .emailVerified(true)
                .build();
        when(userService.createUserIfNotExist(eq("The Octocat"), eq("octocat@github.com"), isNull(), eq("octocat")))
                .thenReturn(stored);

        User resolved = currentUserService.requireUser();
        assertThat(resolved.getId()).isEqualTo(9L);
        assertThat(currentUserService.requireVerifiedUser().getEmailVerified()).isTrue();
        SecurityContextHolder.clearContext();
    }

    @Test
    void missingAuthThrows() {
        SecurityContextHolder.clearContext();
        assertThatThrownBy(() -> currentUserService.requireUser())
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.NOT_AUTHENTICATED.getCode());
    }
}
