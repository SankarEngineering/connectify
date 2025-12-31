package com.sankar.core.domain.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.adapter.output.entity.MessagesEntity;
import com.sankar.core.adapter.output.service.WebSocketNotificationService;
import com.sankar.core.adapter.output.service.pubsub.MessageProducer;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.request.Message;
import com.sankar.core.domain.dto.response.MessagesResponse;
import com.sankar.core.domain.port.input.MessageUseCase;
import com.sankar.core.domain.port.output.MessagePort;
import com.sankar.core.entity.MessageStatus;
import org.json.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public class MessageService implements MessageUseCase {

    final MessageProducer messageProducer;

    final MessagePort messageRepository;

    final WebSocketNotificationService webSocketNotificationService;

    public MessageService(MessageProducer messageProducer, MessagePort messagePort, WebSocketNotificationService webSocketNotificationService) {
        this.messageProducer = messageProducer;
        this.messageRepository = messagePort;
        this.webSocketNotificationService = webSocketNotificationService;
    }

    @Override
    public void sendMessage(Message message) {
        JSONObject messageObj=new JSONObject();
        messageObj.put("from", SecurityUtil.getCurrentUser().getId());
        messageObj.put("to",message.userId());
        messageObj.put("message",message.message());
        messageObj.put("clientId", message.clientId());
        messageProducer.send("chat",messageObj.toString());
    }

    @Override
    public boolean sendToUser(EventOutbox event) {
        JSONObject message = new JSONObject(event.getPayload());
        MessagesEntity messagesEntity = messageRepository.saveMessage(message);
        MessagesResponse messageResponse = MessagesResponse.toMessageResponse(messagesEntity);
        boolean messageSent = webSocketNotificationService.sendMessage(message.getLong("to"), messageResponse);
        if(messageSent){
            messagesEntity.setStatus(MessageStatus.DELIVERED);
            messageRepository.saveMessage(messagesEntity);
            MessagesResponse messageResponse1 = MessagesResponse.toMessageResponse(messagesEntity);
            webSocketNotificationService.sendMessage(messagesEntity.getUser().getId(), messageResponse1);
        }
        return true;
    }

    @Override
    public Page<MessagesResponse> getMessages(Pageable pageable, long userId){
        return messageRepository.getMessage(userId, pageable);
    }
}
