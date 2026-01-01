package com.sankar.core.adapter.output.service.pubsub;

import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.adapter.output.repository.JpaEventRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class MessageProducer {
    private final JpaEventRepository jpaEventRepository;

    @Transactional
    public void send(String topic, String message) {
        EventOutbox event = new EventOutbox();
        event.setTopic(topic);
        event.setPayload(message);
        jpaEventRepository.save(event);
    }
}