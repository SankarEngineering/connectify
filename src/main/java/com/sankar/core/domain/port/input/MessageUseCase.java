package com.sankar.core.domain.port.input;

import com.sankar.core.adapter.output.entity.EventOutbox;
import com.sankar.core.domain.dto.request.Message;

public interface MessageUseCase {
    void sendMessage(Message message);

    boolean sendToUser(EventOutbox event);
}
