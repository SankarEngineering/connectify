package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.MessagesEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.repository.JpaMessageRepository;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.response.MessagesResponse;
import com.sankar.core.domain.port.output.MessagePort;
import com.sankar.core.entity.MessageStatus;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.json.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Transactional
public class MessageRepository implements MessagePort {

    private final EntityManager entityManager;

    private final JpaMessageRepository messageRepository;

    public MessageRepository(EntityManager entityManager, JpaMessageRepository messageRepository) {
        this.entityManager = entityManager;
        this.messageRepository = messageRepository;
    }

    @Override
    public MessagesEntity saveMessage(JSONObject message) {
        MessagesEntity messages = messageRepository.getMessageByClientId(message.getString("clientId"));
        if (messages != null) {
            return messages;
        }
        String sql = """
                INSERT INTO messages (user_id, to_user_id, message,client_id,status) 
                VALUES (?1, ?2, ?3,?4,?5)
                """;
        entityManager.createNativeQuery(sql).setParameter(1, message.getLong("from"))
                .setParameter(2, message.getLong("to"))
                .setParameter(3, message.getString("message"))
                .setParameter(4, message.getString("clientId"))
                .setParameter(5, MessageStatus.RECEIVED.ordinal())
                .executeUpdate();
        return messageRepository.getMessageByClientId(message.getString("clientId"));
    }

    @Override
    public Page<MessagesResponse> getMessage(Long userId, Pageable pageable) {
        UserEntity currentUser = SecurityUtil.getCurrentUser();
        String sql = """
                UPDATE messages set status=?1
                WHERE user_id=?2 and to_user_id=?3 and status=?4
                """;
        entityManager.createNativeQuery(sql)
                .setParameter(1, MessageStatus.DELIVERED)
                .setParameter(2, userId)
                .setParameter(3, currentUser.getId())
                .setParameter(4, MessageStatus.RECEIVED).executeUpdate();

        Page<MessagesEntity> messages = messageRepository.getMessages(pageable, currentUser.getId(), userId);
        List<MessagesResponse> list = messages.getContent().stream().map(MessagesResponse::toMessageResponse).toList();
        return new PageImpl<>(list, pageable, messages.getTotalElements());
    }

    @Override
    public MessagesEntity saveMessage(MessagesEntity messagesEntity) {
        return messageRepository.save(messagesEntity);
    }


}
