package com.sankar.core;

import com.sankar.core.support.ConnectifyPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AttachmentApiIT extends AbstractConnectifyIT {

    @Test
    void outsiderCannotReadAnotherTenantsAttachment() throws Exception {
        SignedInUser owner = signupVerifyAndLogin(uniqueEmail("att-owner"), "Attachment Owner");
        SignedInUser outsider = signupVerifyAndLogin(uniqueEmail("att-out"), "Attachment Outsider");
        long workspaceId = createWorkspace(owner.session(), uniqueName("AttOrg"));
        createWorkspace(outsider.session(), uniqueName("OtherOrg"));
        long channelId = channelIdByName(listChannels(owner.session(), workspaceId), "general");

        MvcResult send = mockMvc.perform(post("/api/chat/messages")
                        .session(owner.session())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channelId":%d,"content":"has a file"}
                                """.formatted(channelId)))
                .andExpect(status().isOk())
                .andReturn();
        long messageId = json(send).get("id").asLong();
        long attachmentId = insertAttachment(messageId);

        int status = mockMvc.perform(get("/api/attachments/{id}", attachmentId).session(outsider.session()))
                .andReturn()
                .getResponse()
                .getStatus();
        assertThat(status)
                .as("IDOR: outsider must not download another tenant's attachment")
                .isIn(403, 404);
    }

    private static long insertAttachment(long messageId) throws Exception {
        var postgres = ConnectifyPostgres.CONTAINER;
        String sql = """
                INSERT INTO attachments (message_id, url, mime_type, size_bytes, file_name, storage_key, storage_type)
                VALUES (?, 'https://example.test/secret.txt', 'text/plain', 12, 'secret.txt', 'it/secret.txt', 'LOCAL')
                RETURNING id
                """;
        try (Connection connection = DriverManager.getConnection(
                postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, messageId);
            try (ResultSet rs = statement.executeQuery()) {
                if (!rs.next()) {
                    throw new IllegalStateException("Attachment insert returned no id");
                }
                return rs.getLong(1);
            }
        }
    }
}
