package com.sankar.core.domain.service;

import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.adapter.output.service.WebSocketNotificationService;
import com.sankar.core.adapter.output.service.pubsub.MessageProducer;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.config.WebSocketSessionRegistry;
import com.sankar.core.domain.dto.request.Message;
import com.sankar.core.domain.port.input.MessageUseCase;
import com.sankar.core.domain.port.output.MessagePort;
import org.json.JSONObject;

public class MessageService implements MessageUseCase {

    final MessageProducer messageProducer;

    final MessagePort messageRepository;

    final WebSocketNotificationService webSocketNotificationService;

    public MessageService(MessageProducer messageProducer, MessagePort messageRepository, WebSocketNotificationService webSocketNotificationService) {
        this.messageProducer = messageProducer;
        this.messageRepository = messageRepository;
        this.webSocketNotificationService = webSocketNotificationService;
    }

    @Override
    public void sendMessage(Message message) {
        JSONObject messageObj=new JSONObject();
        messageObj.put("from", SecurityUtil.getCurrentUser().getId());
        messageObj.put("to",message.userId());
        messageObj.put("message",message.message());
        messageProducer.send("chat",messageObj.toString());
    }

    @Override
    public boolean sendToUser(EventOutbox event) {
        JSONObject message = new JSONObject(event.getPayload());
        webSocketNotificationService.sendMessage(message.getLong("to"),message.getString("message"));
        messageRepository.saveMessage(message);
        return true;
    }
}
