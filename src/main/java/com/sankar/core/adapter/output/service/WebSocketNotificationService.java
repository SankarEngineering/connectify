package com.sankar.core.adapter.output.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.config.WebSocketSessionRegistry;
import netscape.javascript.JSObject;
import org.json.JSONObject;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class WebSocketNotificationService {

    private final SimpMessagingTemplate messagingTemplate;
    private final WebSocketSessionRegistry sessionRegistry;

    public WebSocketNotificationService(SimpMessagingTemplate messagingTemplate,
                                        WebSocketSessionRegistry sessionRegistry) {
        this.messagingTemplate = messagingTemplate;
        this.sessionRegistry = sessionRegistry;
    }

    /**
     * Sends a notification using Spring's user destination mechanism.
     * Preferred when using the default /user prefix.
     */
    public void sendNotificationToUser(Long userId, Object payload) {
        if (sessionRegistry.isUserOnline(userId)) {
            messagingTemplate.convertAndSendToUser(
                    userId.toString(),
                    "/queue/notifications",
                    payload
            );
        }
    }

    /**
     * Sends a raw text message directly to the user's WebSocket session.
     * Useful for low-level control or when bypassing user destinations.
     *
     * @param to      the target user ID
     * @param message the plain text message to send
     */
    public void sendMessage(long to, Object message) {
        String sessionId = sessionRegistry.getSessionId(to);
        if (sessionId == null) {
            System.out.println("Cannot send message: User " + to + " is not connected.");
            return;
        }
        Map<String, Object> headers = new HashMap<>();
        headers.put(SimpMessageHeaderAccessor.SESSION_ID_HEADER, sessionId);
        headers.put(SimpMessageHeaderAccessor.MESSAGE_TYPE_HEADER, SimpMessageType.MESSAGE);
        try {
            ObjectMapper objectMapper=new ObjectMapper();
            objectMapper.registerModule(new JavaTimeModule());
            String jsonString = objectMapper.writeValueAsString(message);
            headers.put(SimpMessageHeaderAccessor.DESTINATION_HEADER, "/queue/direct");
            JSONObject messageToUser = new JSONObject().put("message", jsonString);
            messagingTemplate.convertAndSend("/queue/message/"+to,messageToUser.toString(), headers);
        } catch (JsonProcessingException e) {

        }
    }
}