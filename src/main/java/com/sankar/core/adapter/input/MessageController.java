package com.sankar.core.adapter.input;

import com.sankar.core.adapter.output.entity.MessagesEntity;
import com.sankar.core.domain.dto.request.Message;
import com.sankar.core.domain.dto.response.MessagesResponse;
import com.sankar.core.domain.port.input.MessageUseCase;
import org.json.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
        return ResponseEntity.ok(new JSONObject().put("success",true).toString());
    }

    @GetMapping("/{userId}")
    public ResponseEntity<Page<MessagesResponse>> getMessages(Pageable pageable, @RequestParam("userId")Long userId){
        return ResponseEntity.ok(messageUseCase.getMessages(pageable, userId));
    }

//    @GetMapping()
//    public ResponseEntity<?> getMessages(){
//        messageUseCase.getMessages()
//    }
}
