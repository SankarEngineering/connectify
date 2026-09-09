package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import com.sankar.core.repository.AuthTokenJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest
@AutoConfigureMockMvc
class MvpApiIntegrationTest {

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

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserJpaRepository userRepository;

    @Autowired
    private AuthTokenJpaRepository authTokenRepository;

    @Test
    void signupVerifyWorkspaceChannelAndMessageHappyPath() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ada@example.com","password":"password1","displayName":"Ada Lovelace"}
                                """))
                .andExpect(status().isCreated());

        User user = userRepository.findByEmail("ada@example.com").orElseThrow();
        AuthToken token = authTokenRepository
                .findFirstByUserAndTokenTypeOrderByCreatedAtDesc(user, AuthToken.TokenType.EMAIL_VERIFICATION)
                .orElseThrow();

        MvcResult verifyResult = mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ada@example.com","code":"%s"}
                                """.formatted(token.getToken())))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) verifyResult.getRequest().getSession(false);
        assertThat(session).isNotNull();

        MvcResult workspaceResult = mockMvc.perform(post("/api/workspaces")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Acme"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode workspace = objectMapper.readTree(workspaceResult.getResponse().getContentAsString());
        long workspaceId = workspace.get("id").asLong();

        mockMvc.perform(get("/api/workspaces").session(session))
                .andExpect(status().isOk());

        MvcResult channelsResult = mockMvc.perform(get("/api/workspaces/{id}/channels", workspaceId)
                        .session(session))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode channels = objectMapper.readTree(channelsResult.getResponse().getContentAsString());
        assertThat(channels.get("channels")).isNotEmpty();
        long channelId = channels.get("channels").get(0).get("id").asLong();
        assertThat(channels.get("channels").get(0).get("name").asText()).isEqualTo("general");

        mockMvc.perform(post("/api/chat/messages")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"hello team"}
                                """.formatted(channelId)))
                .andExpect(status().isOk());

        MvcResult messagesResult = mockMvc.perform(get("/api/chat/channels/{id}/messages", channelId)
                        .session(session))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode messages = objectMapper.readTree(messagesResult.getResponse().getContentAsString());
        assertThat(messages.get("messages")).hasSize(1);
        assertThat(messages.get("messages").get(0).get("content").asText()).isEqualTo("hello team");
        assertThat(messages.get("messages").get(0).get("senderName").asText()).isEqualTo("Ada Lovelace");
    }
}
