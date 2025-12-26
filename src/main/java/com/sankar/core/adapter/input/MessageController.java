package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.request.Message;
import com.sankar.core.domain.port.input.MessageUseCase;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/message")
public class MessageController {

    private final MessageUseCase messageUseCase;

    public MessageController(MessageUseCase messageUseCase) {
        this.messageUseCase = messageUseCase;
    }

    @PostMapping("/send")
    public ResponseEntity<?> sendMessage(@RequestBody Message message){
        messageUseCase.sendMessage(message);
        return ResponseEntity.accepted().build();
    }
}
