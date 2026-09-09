package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ChannelApiIT extends AbstractConnectifyIT {

    @Test
    void createListAutoJoinAndMembers() throws Exception {
        SignedInUser owner = signupVerifyAndLogin(uniqueEmail("ch-owner"), "Channel Owner");
        SignedInUser member = signupVerifyAndLogin(uniqueEmail("ch-member"), "Channel Member");
        long workspaceId = createWorkspace(owner.session(), uniqueName("ChanOrg"));
        addWorkspaceMember(owner.session(), workspaceId, member.userId());

        long engId = createChannel(owner.session(), workspaceId, "eng", false);
        long secretId = createChannel(owner.session(), workspaceId, "secret", true);
        long randomId = createChannel(owner.session(), workspaceId, "random", false);

        JsonNode memberVisible = listChannels(member.session(), workspaceId);
        assertThat(channelNames(memberVisible)).contains("general", "eng", "random");
        assertThat(channelNames(memberVisible)).doesNotContain("secret");

        mockMvc.perform(get("/api/channels/{id}", secretId).session(member.session()))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/channels/{id}/join", secretId).session(member.session()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/channels/{id}", engId).session(member.session()))
                .andExpect(status().isOk());
        MvcResult engMembers = mockMvc.perform(get("/api/channels/{id}/members", engId).session(member.session()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(memberUserIds(json(engMembers))).contains(owner.userId(), member.userId());

        mockMvc.perform(post("/api/channels/{id}/join", randomId).session(member.session()))
                .andExpect(status().isOk());
        MvcResult randomMembers = mockMvc.perform(get("/api/channels/{id}/members", randomId).session(owner.session()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(memberUserIds(json(randomMembers))).contains(owner.userId(), member.userId());

        long generalId = channelIdByName(listChannels(owner.session(), workspaceId), "general");
        mockMvc.perform(get("/api/channels/{id}/members", generalId).session(owner.session()))
                .andExpect(status().isOk());
    }

    private static java.util.List<String> channelNames(JsonNode channels) {
        java.util.List<String> names = new java.util.ArrayList<>();
        channels.forEach(channel -> names.add(channel.get("name").asText()));
        return names;
    }

    private static java.util.List<Long> memberUserIds(JsonNode members) {
        java.util.List<Long> ids = new java.util.ArrayList<>();
        members.forEach(member -> ids.add(member.get("userId").asLong()));
        return ids;
    }
}
