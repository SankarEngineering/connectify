package com.sankar.core;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class WorkspaceApiIT extends AbstractConnectifyIT {

    @Test
    void createSeedsPublicGeneralAndListsMineAndMembers() throws Exception {
        SignedInUser ada = signupVerifyAndLogin(uniqueEmail("ws-ada"), "Ada Workspace");
        SignedInUser gus = signupVerifyAndLogin(uniqueEmail("ws-gus"), "Gus Workspace");

        String adaOrg = uniqueName("AdaOrg");
        String gusOrg = uniqueName("GusOrg");
        long adaWorkspaceId = createWorkspace(ada.session(), adaOrg);
        long gusWorkspaceId = createWorkspace(gus.session(), gusOrg);

        JsonNode adaChannels = listChannels(ada.session(), adaWorkspaceId);
        assertThat(adaChannels).isNotEmpty();
        JsonNode general = adaChannels.get(0);
        assertThat(general.get("name").asText()).isEqualTo("general");
        assertThat(channelIsPrivate(general)).isFalse();

        MvcResult adaList = mockMvc.perform(get("/api/workspaces").session(ada.session()))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode adaWorkspaces = json(adaList).get("workspaces");
        assertThat(adaWorkspaces).hasSize(1);
        assertThat(adaWorkspaces.get(0).get("id").asLong()).isEqualTo(adaWorkspaceId);
        assertThat(adaWorkspaces.get(0).get("name").asText()).isEqualTo(adaOrg);

        MvcResult gusList = mockMvc.perform(get("/api/workspaces").session(gus.session()))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode gusWorkspaces = json(gusList).get("workspaces");
        assertThat(gusWorkspaces).hasSize(1);
        assertThat(gusWorkspaces.get(0).get("id").asLong()).isEqualTo(gusWorkspaceId);

        mockMvc.perform(get("/api/workspaces/{id}", adaWorkspaceId).session(gus.session()))
                .andExpect(status().isForbidden());

        MvcResult membersBefore = mockMvc.perform(get("/api/workspaces/{id}/members", adaWorkspaceId)
                        .session(ada.session()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(json(membersBefore)).hasSize(1);
        assertThat(json(membersBefore).get(0).get("userId").asLong()).isEqualTo(ada.userId());
        assertThat(json(membersBefore).get(0).get("role").asText()).isEqualTo("OWNER");

        addWorkspaceMember(ada.session(), adaWorkspaceId, gus.userId());

        MvcResult membersAfter = mockMvc.perform(get("/api/workspaces/{id}/members", adaWorkspaceId)
                        .session(ada.session()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(json(membersAfter)).hasSize(2);
    }

    private static boolean channelIsPrivate(JsonNode channel) {
        if (channel.has("isPrivate")) {
            return channel.get("isPrivate").asBoolean();
        }
        if (channel.has("private")) {
            return channel.get("private").asBoolean();
        }
        throw new AssertionError("Channel JSON missing privacy flag: " + channel);
    }
}
