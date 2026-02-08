package com.sankar.core.controller;

import com.sankar.core.dto.InviteDTOs.*;
import com.sankar.core.entity.Invite;
import com.sankar.core.entity.User;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.InviteService;
import com.sankar.core.service.UserService;
import com.sankar.core.service.WorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Invite", description = "Workspace invite management endpoints")
public class InviteController {

    private final InviteService inviteService;
    private final UserService userService;
    private final WorkspaceService workspaceService;

    @PostMapping("/api/workspaces/{workspaceId}/invites")
    @Operation(summary = "Create an invite for a workspace")
    public ResponseEntity<InviteResponse> createInvite(
            @PathVariable Long workspaceId,
            @RequestBody CreateInviteRequest request,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        Invite invite = inviteService.createInvite(
                workspaceId, request.email(), request.expiresInDays(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(InviteResponse.from(invite));
    }

    @GetMapping("/api/workspaces/{workspaceId}/invites")
    @Operation(summary = "Get all invites for a workspace")
    public ResponseEntity<InviteListResponse> getWorkspaceInvites(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        workspaceService.getMembership(workspaceId, currentUser.getId());

        List<Invite> invites = inviteService.getInvitesForWorkspace(workspaceId);
        List<InviteResponse> responses = invites.stream()
                .map(InviteResponse::from)
                .toList();
        return ResponseEntity.ok(new InviteListResponse(responses));
    }

    @GetMapping("/api/invites/pending")
    @Operation(summary = "Get pending invites for current user")
    public ResponseEntity<PendingInvitesResponse> getPendingInvites(
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        List<Invite> invites = inviteService.getPendingInvitesForEmail(currentUser.getEmail());
        List<InviteResponse> responses = invites.stream()
                .map(InviteResponse::from)
                .toList();
        return ResponseEntity.ok(new PendingInvitesResponse(responses));
    }

    @PostMapping("/api/invites/{inviteId}/accept")
    @Operation(summary = "Accept an invite")
    public ResponseEntity<InviteResponse> acceptInvite(
            @PathVariable Long inviteId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        Invite invite = inviteService.acceptInvite(inviteId, currentUser);
        return ResponseEntity.ok(InviteResponse.from(invite));
    }

    @PostMapping("/api/invites/{inviteId}/reject")
    @Operation(summary = "Reject an invite")
    public ResponseEntity<InviteResponse> rejectInvite(
            @PathVariable Long inviteId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        Invite invite = inviteService.rejectInvite(inviteId, currentUser);
        return ResponseEntity.ok(InviteResponse.from(invite));
    }

    @DeleteMapping("/api/invites/{inviteId}")
    @Operation(summary = "Cancel an invite")
    public ResponseEntity<Void> cancelInvite(
            @PathVariable Long inviteId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        inviteService.cancelInvite(inviteId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/invites/{inviteId}/resend")
    @Operation(summary = "Resend an invite with new expiration")
    public ResponseEntity<InviteResponse> resendInvite(
            @PathVariable Long inviteId,
            @RequestParam(required = false) Integer expiresInDays,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        Invite invite = inviteService.resendInvite(inviteId, expiresInDays, currentUser);
        return ResponseEntity.ok(InviteResponse.from(invite));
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

