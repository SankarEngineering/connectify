package com.sankar.core.controller;

import com.sankar.core.dto.ChannelDTOs.AddChannelMemberRequest;
import com.sankar.core.dto.ChannelDTOs.ChannelListResponse;
import com.sankar.core.dto.ChannelDTOs.ChannelMemberResponse;
import com.sankar.core.dto.ChannelDTOs.CreateChannelRequest;
import com.sankar.core.dto.ChatDTOs.ChannelResponse;
import com.sankar.core.entity.User;
import com.sankar.core.service.ChannelService;
import com.sankar.core.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Channel", description = "Named public/private channels inside a workspace")
public class ChannelController {

    private final ChannelService channelService;
    private final CurrentUserService currentUserService;

    @PostMapping("/api/workspaces/{workspaceId}/channels")
    @Operation(summary = "Create a named channel in a workspace")
    public ResponseEntity<ChannelResponse> createChannel(
            @PathVariable Long workspaceId,
            @Valid @RequestBody CreateChannelRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        ChannelResponse response = channelService.createChannel(workspaceId, request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/api/workspaces/{workspaceId}/channels")
    @Operation(summary = "List visible channels in a workspace (public + private membership)")
    public ResponseEntity<ChannelListResponse> listChannels(@PathVariable Long workspaceId) {
        User currentUser = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(new ChannelListResponse(channelService.listChannels(workspaceId, currentUser)));
    }

    @GetMapping("/api/channels/{channelId}")
    @Operation(summary = "Get channel details; joining a public channel if needed")
    public ResponseEntity<ChannelResponse> getChannel(@PathVariable Long channelId) {
        User currentUser = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(channelService.getChannel(channelId, currentUser));
    }

    @GetMapping("/api/channels/{channelId}/members")
    @Operation(summary = "List channel members")
    public ResponseEntity<List<ChannelMemberResponse>> listMembers(@PathVariable Long channelId) {
        User currentUser = currentUserService.requireVerifiedUser();
        List<ChannelMemberResponse> members = channelService.listMembers(channelId, currentUser).stream()
                .map(ChannelMemberResponse::from)
                .toList();
        return ResponseEntity.ok(members);
    }

    @PostMapping("/api/channels/{channelId}/members")
    @Operation(summary = "Add a workspace member to a channel")
    public ResponseEntity<ChannelMemberResponse> addMember(
            @PathVariable Long channelId,
            @Valid @RequestBody AddChannelMemberRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ChannelMemberResponse.from(channelService.addMember(channelId, request.userId(), currentUser)));
    }

    @PostMapping("/api/channels/{channelId}/join")
    @Operation(summary = "Join a public channel")
    public ResponseEntity<ChannelMemberResponse> join(@PathVariable Long channelId) {
        User currentUser = currentUserService.requireVerifiedUser();
        return ResponseEntity.ok(ChannelMemberResponse.from(channelService.joinChannel(channelId, currentUser)));
    }

    @DeleteMapping("/api/channels/{channelId}/members/{userId}")
    @Operation(summary = "Leave a channel or remove a member")
    public ResponseEntity<Void> removeMember(
            @PathVariable Long channelId,
            @PathVariable Long userId) {
        User currentUser = currentUserService.requireVerifiedUser();
        channelService.removeMember(channelId, userId, currentUser);
        return ResponseEntity.noContent().build();
    }
}
