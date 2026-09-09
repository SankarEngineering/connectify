package com.sankar.core.controller;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.service.ChatService;
import com.sankar.core.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Tag(name = "Chat", description = "Chat and messaging endpoints")
public class ChatController {

    private final ChatService chatService;
    private final CurrentUserService currentUserService;

    @PostMapping("/messages")
    @Operation(summary = "Send a message")
    public ResponseEntity<MessageResponse> sendMessage(@Valid @RequestBody SendMessageRequest request) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(chatService.sendMessage(user.getId(), request));
    }

    @GetMapping("/channels/{channelId}/messages")
    @Operation(summary = "Get messages for a channel")
    public ResponseEntity<MessageListResponse> getMessages(
            @PathVariable Long channelId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(chatService.getMessages(user.getId(), channelId, page, size));
    }

    @GetMapping("/workspaces/{workspaceId}/recent")
    @Operation(summary = "Get recent chats for a workspace")
    public ResponseEntity<RecentChatsResponse> getRecentChats(@PathVariable Long workspaceId) {
        User user = currentUserService.requireVerifiedUser();
        var channels = chatService.getRecentChats(user.getId(), workspaceId);
        return ResponseEntity.ok(new RecentChatsResponse(channels));
    }

    @GetMapping("/channels/{channelId}")
    @Operation(summary = "Get channel details")
    public ResponseEntity<ChannelResponse> getChannel(@PathVariable Long channelId) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(chatService.getChannel(user.getId(), channelId));
    }

    @PostMapping("/dm")
    @Operation(summary = "Get or create a DM channel with another user")
    public ResponseEntity<ChannelResponse> getOrCreateDM(@Valid @RequestBody CreateDMRequest request) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(chatService.getOrCreateDM(user.getId(), request));
    }

    @PostMapping("/group")
    @Operation(summary = "Create a GROUP conversation (not a named CHANNEL)")
    public ResponseEntity<ChannelResponse> getOrCreateGroup(@Valid @RequestBody CreateChannelRequest request) {
        User user = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(chatService.getOrCreateGroup(user.getId(), request));
    }

    @PostMapping("/channels/{channelId}/read")
    @Operation(summary = "Mark channel as read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable Long channelId,
            @RequestParam(required = false) Long lastReadMessageId
    ) {
        User user = currentUserService.requireVerifiedUser();
        chatService.markChannelAsRead(user.getId(), channelId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/messages/read")
    @Operation(summary = "Mark specific messages as read")
    public ResponseEntity<Void> markMessagesAsRead(@RequestBody MarkMessagesReadRequest request) {
        User user = currentUserService.requireVerifiedUser();
        chatService.markMessagesAsRead(user.getId(), request.channelId(), request.messageIds());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/search")
    @Operation(summary = "Search messages using full-text search")
    public ResponseEntity<SearchMessagesResponse> searchMessages(
            @RequestParam Long workspaceId,
            @RequestParam(required = false) Long channelId,
            @RequestParam String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        User user = currentUserService.requireVerifiedUser();
        SearchMessagesRequest request = new SearchMessagesRequest(
                workspaceId, channelId, query, SearchType.MESSAGE, page, size);
        return ResponseEntity.ok(chatService.searchMessages(user.getId(), request));
    }
}
