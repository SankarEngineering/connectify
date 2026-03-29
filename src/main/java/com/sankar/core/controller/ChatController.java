package com.sankar.core.controller;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.ChatService;
import com.sankar.core.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Tag(name = "Chat", description = "Chat and messaging endpoints")
public class ChatController {

    private final ChatService chatService;
    private final UserService userService;

    @PostMapping("/messages")
    @Operation(summary = "Send a message")
    public ResponseEntity<MessageResponse> sendMessage(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestBody SendMessageRequest request,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        MessageResponse response = chatService.sendMessage(userId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/channels/{channelId}/messages")
    @Operation(summary = "Get messages for a channel")
    public ResponseEntity<MessageListResponse> getMessages(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long channelId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        MessageListResponse response = chatService.getMessages(userId, channelId, page, size);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/workspaces/{workspaceId}/recent")
    @Operation(summary = "Get recent chats for a workspace")
    public ResponseEntity<RecentChatsResponse> getRecentChats(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long workspaceId,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        var channels = chatService.getRecentChats(userId, workspaceId);
        return ResponseEntity.ok(new RecentChatsResponse(channels));
    }

    @GetMapping("/channels/{channelId}")
    @Operation(summary = "Get channel details")
    public ResponseEntity<ChannelResponse> getChannel(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long channelId,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        ChannelResponse response = chatService.getChannel(userId, channelId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/dm")
    @Operation(summary = "Get or create a DM channel with another user")
    public ResponseEntity<ChannelResponse> getOrCreateDM(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestBody CreateDMRequest request,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        ChannelResponse response = chatService.getOrCreateDM(userId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/group")
    @Operation(summary = "Get or create Group with user")
    public ResponseEntity<ChannelResponse> getOrCreateGroup(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestBody  CreateChannelRequest request,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        ChannelResponse response = chatService.getOrCreateGroup(userId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/channels/{channelId}/read")
    @Operation(summary = "Mark channel as read")
    public ResponseEntity<Void> markAsRead(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long channelId,
            @RequestParam(required = false) Long lastReadMessageId,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        chatService.markChannelAsRead(userId, channelId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/messages/read")
    @Operation(summary = "Mark specific messages as read")
    public ResponseEntity<Void> markMessagesAsRead(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestBody MarkMessagesReadRequest request,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        chatService.markMessagesAsRead(userId, request.channelId(), request.messageIds());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/search")
    @Operation(summary = "Search messages using full-text search")
    public ResponseEntity<SearchMessagesResponse> searchMessages(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestParam Long workspaceId,
            @RequestParam(required = false) Long channelId,
            @RequestParam String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpSession session
    ) {
        Long userId = getCurrentUser(principal, session).getId();
        SearchMessagesRequest request = new SearchMessagesRequest(workspaceId, channelId, query,SearchType.MESSAGE, page, size);
        SearchMessagesResponse response = chatService.searchMessages(userId, request);
        return ResponseEntity.ok(response);
    }

    /**
     * Get current user from either OAuth2 principal or session (for email/password auth).
     */
    private User getCurrentUser(OAuth2User principal, HttpSession session) {
        // First try OAuth2 authentication
        if (principal != null) {
            String oauthId = principal.getName();
            return userService.findByOauthId(oauthId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        // Then try session-based authentication (email/password)
        Long userId = (Long) session.getAttribute("userId");
        if (userId != null) {
            return userService.findById(userId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
        }

        throw new CommonException(ErrorCode.USER_NOT_EXIST);
    }
}

