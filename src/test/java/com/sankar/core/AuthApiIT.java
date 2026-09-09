package com.sankar.core;

import com.sankar.core.config.RlsAwareDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import javax.sql.DataSource;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Login;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthApiIT extends AbstractConnectifyIT {

    @Autowired
    private DataSource dataSource;

    @Test
    void applicationDataSourceAppliesRlsGuCsOnCheckout() {
        assertThat(dataSource).isInstanceOf(RlsAwareDataSource.class);
    }

    @Test
    void signupVerifyLoginMeAndLogout() throws Exception {
        String email = uniqueEmail("auth");
        String displayName = "Ada Auth";

        mockMvc.perform(post("/api/auth/signup")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","displayName":"%s"}
                                """.formatted(email, PASSWORD, displayName)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.emailVerified").value(false));

        mockMvc.perform(post("/api/auth/verify-email")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","code":"%s"}
                                """.formatted(email, verificationCode(email))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(true));

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andReturn();
        MockHttpSession session = (MockHttpSession) login.getRequest().getSession(false);
        assertThat(session).isNotNull();

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.displayName").value(displayName))
                .andExpect(jsonPath("$.emailVerified").value(true));

        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meAndWorkspacesRejectAnonymous() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/workspaces"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/workspaces")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Nope"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void oauthShapedSessionServesMeWithoutGitHub() throws Exception {
        String login = "octocat-" + UUID.randomUUID();
        String email = uniqueEmail("oauth");
        DefaultOAuth2User principal = new DefaultOAuth2User(
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Map.of("login", login, "name", "The Octocat", "email", email),
                "login");

        mockMvc.perform(get("/api/auth/me").with(oauth2Login().oauth2User(principal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.displayName").value("The Octocat"))
                .andExpect(jsonPath("$.emailVerified").value(true));
    }

    @Test
    void loginIsRateLimitedAfterBurst() throws Exception {
        RequestPostProcessor ip = uniqueClient();
        String email = uniqueEmail("burst");
        int lastStatus = 0;
        for (int i = 0; i < 11; i++) {
            lastStatus = mockMvc.perform(post("/api/auth/login")
                            .with(ip)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email":"%s","password":"wrong-pass"}
                                    """.formatted(email)))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        }
        assertThat(lastStatus).isEqualTo(429);
    }
}
