package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MessageApiIT extends AbstractConnectifyIT {

    @Test
    void sendAndListMessagesInChannel() throws Exception {
        SignedInUser ada = signupVerifyAndLogin(uniqueEmail("msg-ada"), "Ada Messenger");
        long workspaceId = createWorkspace(ada.session(), uniqueName("MsgOrg"));
        long channelId = channelIdByName(listChannels(ada.session(), workspaceId), "general");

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
        assertThat(messages.get(0).get("senderName").asText()).isEqualTo("Ada Messenger");
    }

    @Test
    void rejectsAccessToAnotherTenantsChannel() throws Exception {
        SignedInUser ada = signupVerifyAndLogin(uniqueEmail("iso-ada"), "Ada Isolated");
        SignedInUser gus = signupVerifyAndLogin(uniqueEmail("iso-gus"), "Gus Isolated");
        long adaWorkspace = createWorkspace(ada.session(), uniqueName("AdaIso"));
        createWorkspace(gus.session(), uniqueName("GusIso"));
        long adaChannel = channelIdByName(listChannels(ada.session(), adaWorkspace), "general");

        mockMvc.perform(post("/api/chat/messages")
                        .session(ada.session())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"secret to ada org"}
                                """.formatted(adaChannel)))
                .andExpect(status().isOk());

        int listStatus = mockMvc.perform(get("/api/chat/channels/{id}/messages", adaChannel)
                        .session(gus.session()))
                .andReturn()
                .getResponse()
                .getStatus();
        int sendStatus = mockMvc.perform(post("/api/chat/messages")
                        .session(gus.session())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"intrusion"}
                                """.formatted(adaChannel)))
                .andReturn()
                .getResponse()
                .getStatus();

        assertThat(listStatus).isIn(403, 404);
        assertThat(sendStatus).isIn(403, 404);
    }
}
