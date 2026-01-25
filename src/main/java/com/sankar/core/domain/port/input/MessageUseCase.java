package com.sankar.core.domain.port.input;

import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.adapter.output.entity.MessagesEntity;
import com.sankar.core.domain.dto.request.Message;
import com.sankar.core.domain.dto.response.MessagesResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface MessageUseCase {
    void sendMessage(Message message);

    boolean sendToUser(EventOutbox event);

    Page<MessagesResponse> getMessages(Pageable pageable, long userId);
}
