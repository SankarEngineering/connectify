package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MvpApiIntegrationTest extends AbstractConnectifyIT {

    @Test
    void signupVerifyWorkspaceChannelAndMessageHappyPath() throws Exception {
        SignedInUser ada = signupVerifyAndLogin(uniqueEmail("mvp-ada"), "Ada Lovelace");
        long workspaceId = createWorkspace(ada.session(), "Acme");

        mockMvc.perform(get("/api/workspaces").session(ada.session()))
                .andExpect(status().isOk());

        JsonNode channels = listChannels(ada.session(), workspaceId);
        assertThat(channels).isNotEmpty();
        long channelId = channels.get(0).get("id").asLong();
        assertThat(channels.get(0).get("name").asText()).isEqualTo("general");

        mockMvc.perform(post("/api/chat/messages")
                        .session(ada.session())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"hello team"}
                                """.formatted(channelId)))
                .andExpect(status().isOk());

        MvcResult messagesResult = mockMvc.perform(get("/api/chat/channels/{id}/messages", channelId)
                        .session(ada.session()))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode messages = json(messagesResult).get("messages");
        assertThat(messages).hasSize(1);
        assertThat(messages.get(0).get("content").asText()).isEqualTo("hello team");
        assertThat(messages.get(0).get("senderName").asText()).isEqualTo("Ada Lovelace");
    }
}
