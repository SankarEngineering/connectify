package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import com.sankar.core.repository.AuthTokenJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.support.ConnectifyPostgres;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public abstract class AbstractConnectifyIT {

    private static final AtomicInteger IP_SEQ = new AtomicInteger(1);
    protected static final String PASSWORD = "password1";

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        ConnectifyPostgres.register(registry);
    }

    @Autowired
    protected MockMvc mockMvc;

    protected final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    protected UserJpaRepository userRepository;

    @Autowired
    protected AuthTokenJpaRepository authTokenRepository;

    protected record SignedInUser(MockHttpSession session, long userId, String email, String displayName) {}

    protected static String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@example.com";
    }

    protected static String uniqueName(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    protected RequestPostProcessor uniqueClient() {
        int n = IP_SEQ.getAndIncrement();
        String ip = "10." + ((n >> 16) & 0xff) + "." + ((n >> 8) & 0xff) + "." + (n & 0xff);
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    protected JsonNode json(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    protected String verificationCode(String email) {
        User user = userRepository.findByEmail(email).orElseThrow();
        return authTokenRepository
                .findFirstByUserAndTokenTypeOrderByCreatedAtDesc(user, AuthToken.TokenType.EMAIL_VERIFICATION)
                .orElseThrow()
                .getToken();
    }

    protected SignedInUser signupVerifyAndLogin(String email, String displayName) throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","displayName":"%s"}
                                """.formatted(email, PASSWORD, displayName)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/verify-email")
                        .with(uniqueClient())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","code":"%s"}
                                """.formatted(email, verificationCode(email))))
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
        return new SignedInUser(session, userId, email, displayName);
    }

    protected long createWorkspace(MockHttpSession session, String name) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/workspaces")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"%s"}
                                """.formatted(name)))
                .andReturn();
        int status = result.getResponse().getStatus();
        if (status != 201) {
            throw new AssertionError("create workspace expected 201 but was " + status
                    + " body=" + result.getResponse().getContentAsString());
        }
        return json(result).get("id").asLong();
    }

    protected JsonNode listChannels(MockHttpSession session, long workspaceId) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/workspaces/{id}/channels", workspaceId).session(session))
                .andExpect(status().isOk())
                .andReturn();
        return json(result).get("channels");
    }

    protected long channelIdByName(JsonNode channels, String name) {
        for (JsonNode channel : channels) {
            if (name.equals(channel.get("name").asText())) {
                return channel.get("id").asLong();
            }
        }
        throw new AssertionError("No channel named " + name + " in " + channels);
    }

    protected long createChannel(MockHttpSession session, long workspaceId, String name, boolean isPrivate)
            throws Exception {
        MvcResult result = mockMvc.perform(post("/api/workspaces/{id}/channels", workspaceId)
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"%s","isPrivate":%s,"memberIds":[]}
                                """.formatted(name, isPrivate)))
                .andExpect(status().isCreated())
                .andReturn();
        return json(result).get("id").asLong();
    }

    protected void addWorkspaceMember(MockHttpSession ownerSession, long workspaceId, long userId) throws Exception {
        mockMvc.perform(post("/api/workspaces/{id}/members", workspaceId)
                        .session(ownerSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":%d,"role":"MEMBER"}
                                """.formatted(userId)))
                .andExpect(status().isCreated());
    }
}
