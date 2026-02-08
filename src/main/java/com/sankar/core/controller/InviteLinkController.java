package com.sankar.core.controller;

import com.sankar.core.dto.InviteLinkDTOs.*;
import com.sankar.core.entity.InviteLink;
import com.sankar.core.entity.User;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.InviteLinkService;
import com.sankar.core.service.UserService;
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
@Tag(name = "Invite Links", description = "Token-based workspace invite link endpoints")
public class InviteLinkController {

    private final InviteLinkService inviteLinkService;
    private final UserService userService;

    @PostMapping("/api/workspaces/{workspaceId}/invite-links")
    @Operation(summary = "Create an invite link for a workspace")
    public ResponseEntity<InviteLinkResponse> createInviteLink(
            @PathVariable Long workspaceId,
            @RequestBody CreateInviteLinkRequest request,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        InviteLink link = inviteLinkService.createInviteLink(
                workspaceId, request.role(), request.maxUses(), request.expiresInDays(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(InviteLinkResponse.from(link));
    }

    @GetMapping("/api/workspaces/{workspaceId}/invite-links")
    @Operation(summary = "Get all invite links for a workspace")
    public ResponseEntity<InviteLinkListResponse> getWorkspaceInviteLinks(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        List<InviteLink> links = inviteLinkService.getWorkspaceInviteLinks(workspaceId, currentUser);
        List<InviteLinkResponse> responses = links.stream()
                .map(InviteLinkResponse::from)
                .toList();
        return ResponseEntity.ok(new InviteLinkListResponse(responses));
    }

    @GetMapping("/api/invite-links/{token}")
    @Operation(summary = "Get invite link info (public - for preview before joining)")
    public ResponseEntity<InviteLinkInfoResponse> getInviteLinkInfo(@PathVariable String token) {
        InviteLink link = inviteLinkService.getInviteLinkInfo(token);
        return ResponseEntity.ok(InviteLinkInfoResponse.from(link));
    }

    @PostMapping("/api/invite-links/{token}/join")
    @Operation(summary = "Join a workspace using an invite link token")
    public ResponseEntity<JoinViaLinkResponse> joinViaInviteLink(
            @PathVariable String token,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        WorkspaceMember member = inviteLinkService.joinViaInviteLink(token, currentUser);
        return ResponseEntity.ok(new JoinViaLinkResponse(
                member.getWorkspace().getId(),
                member.getWorkspace().getName(),
                member.getRole()
        ));
    }

    @PatchMapping("/api/invite-links/{linkId}/deactivate")
    @Operation(summary = "Deactivate an invite link")
    public ResponseEntity<InviteLinkResponse> deactivateInviteLink(
            @PathVariable Long linkId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        InviteLink link = inviteLinkService.deactivateInviteLink(linkId, currentUser);
        return ResponseEntity.ok(InviteLinkResponse.from(link));
    }

    @DeleteMapping("/api/invite-links/{linkId}")
    @Operation(summary = "Delete an invite link")
    public ResponseEntity<Void> deleteInviteLink(
            @PathVariable Long linkId,
            @AuthenticationPrincipal OAuth2User principal,
            HttpSession session) {
        User currentUser = getCurrentUser(principal, session);
        inviteLinkService.deleteInviteLink(linkId, currentUser);
        return ResponseEntity.noContent().build();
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

