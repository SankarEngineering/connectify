package com.sankar.core.adapter.output.service.pubsub;

import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.adapter.output.repository.JpaEventRepository;
import com.sankar.core.adapter.output.service.redis.KeyValueStore;
import com.sankar.core.config.WebSocketSessionRegistry;
import com.sankar.core.domain.port.input.MessageUseCase;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class MessageConsumer {

    private final JpaEventRepository jpaEventRepository;

    private final MessageUseCase messageUseCase;

    private final KeyValueStore keyValueStore;

    private final WebSocketSessionRegistry webSocketSessionRegistry;

    @Scheduled(fixedDelay = 100)
    @Transactional
    public void consumeMessages() {
        List<EventOutbox> pendingEvents = jpaEventRepository.findNextAvailableMessages();
        if (pendingEvents.isEmpty()) return;
        for (EventOutbox event : pendingEvents) {
            try {
                log.info("Worker {} processing: {}", Thread.currentThread().getName(), event.getPayload());
                if (event.getTopic().equals("chat")) {
                    JSONObject chat = new JSONObject(event.getPayload());
                    long id = chat.getLong("to");
                    boolean isOnline = keyValueStore.sIsMember("online", String.valueOf(id));
                    if (isOnline) {
                        if (webSocketSessionRegistry.getSessionId(id)!=null) {
                            processMessages(event);
                        }
                    }else {
                        processMessages(event);
                    }
                }
            } catch (Exception e) {
                log.error("Failed to process event {}", event.getId());
            }
        }
    }

    private void processMessages(EventOutbox event) {
        messageUseCase.sendToUser(event);
        event.setProcessed(true);
        jpaEventRepository.save(event);
    }
}