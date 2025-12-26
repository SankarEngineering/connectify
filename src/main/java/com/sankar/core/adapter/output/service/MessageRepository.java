package com.sankar.core.adapter.output.service;

import com.sankar.core.domain.port.output.MessagePort;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.json.JSONObject;
import org.springframework.stereotype.Service;

@Service
public class MessageRepository implements MessagePort {

    private final EntityManager entityManager;

    public MessageRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Transactional // Required for update/insert
    public void saveMessage(JSONObject message) {
        String sql = """
                INSERT INTO messages (user_id, to_user_id, message) 
                VALUES (?1, ?2, ?3)
                """;

        entityManager.createNativeQuery(sql)
                .setParameter(1, message.getLong("from"))
                .setParameter(2, message.getLong("to"))
                .setParameter(3, message.getString("message"))
                .executeUpdate();
    }
}
