package com.sankar.core.domain.port.output;

import com.sankar.core.adapter.output.entity.MessagesEntity;
import com.sankar.core.domain.dto.response.MessagesResponse;
import org.json.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface MessagePort {

    MessagesEntity saveMessage(JSONObject message);

    Page<MessagesResponse> getMessage(Long userId, Pageable pageable);

    MessagesEntity saveMessage(MessagesEntity messagesEntity);
}
