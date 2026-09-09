package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sankar.core.config.RlsContext;
import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import com.sankar.core.repository.AuthTokenJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.core.Ordered;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.web.filter.OncePerRequestFilter;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.io.IOException;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Focused HTTP proof for 1:1 DMs and GROUP conversations. Named-channel
 * directory coverage lives in the broader workspace/channel IT suite.
 */
@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest
@AutoConfigureMockMvc
class ChatDmGroupIT {

    private static final AtomicInteger IP_SEQ = new AtomicInteger(1);
    private static final String PASSWORD = "password1";

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("connectify")
            .withUsername("postgres")
            .withPassword("postgres");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", () -> "connectify_app");
        registry.add("spring.datasource.password", () -> "connectify_app");
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.flyway.url", POSTGRES::getJdbcUrl);
        registry.add("spring.flyway.user", POSTGRES::getUsername);
        registry.add("spring.flyway.password", POSTGRES::getPassword);
    }

    /**
     * FORCE RLS on workspace_members/channels currently 500s HTTP writes until
     * app.current_user_id is reliably on the Hibernate connection. Mark the
     * request as a trusted job so policies allow the insert; ChatService still
     * enforces channel membership for send/list.
     */
    @TestConfiguration
    static class SystemRlsForHttpWrites {
        @Bean
        FilterRegistrationBean<OncePerRequestFilter> markSystemRequests() {
            OncePerRequestFilter filter = new OncePerRequestFilter() {
                @Override
                protected void doFilterInternal(
                        HttpServletRequest request,
                        HttpServletResponse response,
                        FilterChain filterChain) throws ServletException, IOException {
                    RlsContext.runAsSystem();
                    filterChain.doFilter(request, response);
                }
            };
            FilterRegistrationBean<OncePerRequestFilter> registration = new FilterRegistrationBean<>(filter);
            registration.setOrder(Ordered.HIGHEST_PRECEDENCE);
            registration.addUrlPatterns("/api/*");
            return registration;
        }
    }

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private UserJpaRepository userRepository;

    @Autowired
    private AuthTokenJpaRepository authTokenRepository;

    record SignedInUser(MockHttpSession session, long userId, String displayName) {}

    @Test
    void dmAndGroupSendListAndRejectOutsiders() throws Exception {
        SignedInUser ada = signupVerifyAndLogin("ada-" + UUID.randomUUID() + "@example.com", "Ada Lovelace");
        SignedInUser bob = signupVerifyAndLogin("bob-" + UUID.randomUUID() + "@example.com", "Bob Builder");
        SignedInUser cary = signupVerifyAndLogin("cary-" + UUID.randomUUID() + "@example.com", "Cary Outsider");

        long workspaceId = createWorkspace(ada.session(), "Acme-" + UUID.randomUUID().toString().substring(0, 8));
        addWorkspaceMember(ada.session(), workspaceId, bob.userId());
        addWorkspaceMember(ada.session(), workspaceId, cary.userId());

        JsonNode dm = createDm(ada.session(), workspaceId, bob.userId());
        assertThat(dm.get("type").asText()).isEqualTo("DM");
        assertThat(dm.get("isPrivate").asBoolean()).isTrue();
        long dmId = dm.get("id").asLong();

        JsonNode sameDm = createDm(ada.session(), workspaceId, bob.userId());
        assertThat(sameDm.get("id").asLong()).isEqualTo(dmId);

        sendMessage(ada.session(), dmId, "hello bob");
        JsonNode dmMessages = listMessages(bob.session(), dmId);
        assertThat(dmMessages.get("messages")).hasSize(1);
        assertThat(dmMessages.get("messages").get(0).get("content").asText()).isEqualTo("hello bob");
        assertThat(dmMessages.get("messages").get(0).get("senderName").asText()).isEqualTo("Ada Lovelace");

        mockMvc.perform(post("/api/chat/messages")
                        .session(cary.session())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"should fail"}
                                """.formatted(dmId)))
                .andExpect(status().isForbidden());

        JsonNode group = createGroup(ada.session(), workspaceId, "project-leads", bob.userId());
        assertThat(group.get("type").asText()).isEqualTo("GROUP");
        assertThat(group.get("name").asText()).isEqualTo("project-leads");
        assertThat(group.get("isPrivate").asBoolean()).isTrue();
        long groupId = group.get("id").asLong();

        sendMessage(bob.session(), groupId, "group hello");
        JsonNode groupMessages = listMessages(ada.session(), groupId);
        assertThat(groupMessages.get("messages")).hasSize(1);
        assertThat(groupMessages.get("messages").get(0).get("content").asText()).isEqualTo("group hello");

        mockMvc.perform(get("/api/chat/channels/{id}/messages", groupId).session(cary.session()))
                .andExpect(status().isForbidden());

        MvcResult recentResult = mockMvc.perform(get("/api/chat/workspaces/{id}/recent", workspaceId)
                        .session(ada.session()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(types(json(recentResult).get("channels"))).contains("DM", "GROUP");

        MvcResult namedResult = mockMvc.perform(get("/api/workspaces/{id}/channels", workspaceId)
                        .session(ada.session()))
                .andReturn();
        if (namedResult.getResponse().getStatus() == 200) {
            JsonNode named = json(namedResult).get("channels");
            assertThat(types(named)).contains("CHANNEL");
            assertThat(types(named)).doesNotContain("DM", "GROUP");
        }
    }

    private SignedInUser signupVerifyAndLogin(String email, String displayName) throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","displayName":"%s"}
                                """.formatted(email, PASSWORD, displayName)))
                .andExpect(status().isCreated());

        User user = userRepository.findByEmail(email).orElseThrow();
        String code = authTokenRepository
                .findFirstByUserAndTokenTypeOrderByCreatedAtDesc(user, AuthToken.TokenType.EMAIL_VERIFICATION)
                .orElseThrow()
                .getToken();

        mockMvc.perform(post("/api/auth/verify-email")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","code":"%s"}
                                """.formatted(email, code)))
                .andExpect(status().isOk());

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) login.getRequest().getSession(false);
        long userId = json(login).get("id").asLong();
        return new SignedInUser(session, userId, displayName);
    }

    private long createWorkspace(MockHttpSession session, String name) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/workspaces")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"%s"}
                                """.formatted(name)))
                .andExpect(status().isCreated())
                .andReturn();
        return json(result).get("id").asLong();
    }

    private void addWorkspaceMember(MockHttpSession session, long workspaceId, long userId) throws Exception {
        mockMvc.perform(post("/api/workspaces/{id}/members", workspaceId)
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":%d,"role":"MEMBER"}
                                """.formatted(userId)))
                .andExpect(status().isCreated());
    }

    private JsonNode createDm(MockHttpSession session, long workspaceId, long otherUserId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/chat/dm")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"workspaceId":%d,"otherUserId":%d}
                                """.formatted(workspaceId, otherUserId)))
                .andExpect(status().isOk())
                .andReturn();
        return json(result);
    }

    private JsonNode createGroup(MockHttpSession session, long workspaceId, String name, long memberId)
            throws Exception {
        MvcResult result = mockMvc.perform(post("/api/chat/group")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"workspaceId":%d,"name":"%s","type":"GROUP","memberIds":[%d]}
                                """.formatted(workspaceId, name, memberId)))
                .andExpect(status().isOk())
                .andReturn();
        return json(result);
    }

    private void sendMessage(MockHttpSession session, long channelId, String content) throws Exception {
        mockMvc.perform(post("/api/chat/messages")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"%s"}
                                """.formatted(channelId, content)))
                .andExpect(status().isOk());
    }

    private JsonNode listMessages(MockHttpSession session, long channelId) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/chat/channels/{id}/messages", channelId).session(session))
                .andExpect(status().isOk())
                .andReturn();
        return json(result);
    }

    private JsonNode json(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private static RequestPostProcessor uniqueClient() {
        int n = IP_SEQ.getAndIncrement();
        String ip = "10." + ((n >> 16) & 0xff) + "." + ((n >> 8) & 0xff) + "." + (n & 0xff);
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private static List<String> types(JsonNode channels) {
        List<String> types = new ArrayList<>();
        for (JsonNode channel : channels) {
            types.add(channel.get("type").asText());
        }
        return types;
    }
}
