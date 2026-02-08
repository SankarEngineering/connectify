package com.sankar.core.controller;

import com.sankar.core.dto.WorkspaceDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.service.UserService;
import com.sankar.core.service.WorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
@RequiredArgsConstructor
@Tag(name = "Workspace", description = "Workspace management endpoints")
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final UserService userService;

    @PostMapping
    @Operation(summary = "Create a new workspace")
    public ResponseEntity<WorkspaceResponse> createWorkspace(
            @RequestBody CreateWorkspaceRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        Workspace workspace = workspaceService.createWorkspace(request.name(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(WorkspaceResponse.from(workspace));
    }

    @GetMapping
    @Operation(summary = "Get all workspaces for current user")
    public ResponseEntity<WorkspaceListResponse> getMyWorkspaces(
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        List<Workspace> workspaces = workspaceService.getWorkspacesForUser(currentUser.getId());
        List<WorkspaceResponse> responses = workspaces.stream()
                .map(WorkspaceResponse::from)
                .toList();
        return ResponseEntity.ok(new WorkspaceListResponse(responses));
    }

    @GetMapping("/{workspaceId}")
    @Operation(summary = "Get workspace by ID")
    public ResponseEntity<WorkspaceDetailResponse> getWorkspace(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        
        // Verify user is a member
        workspaceService.getMembership(workspaceId, currentUser.getId());
        
        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
        List<WorkspaceMember> members = workspaceService.getWorkspaceMembers(workspaceId);
        
        List<WorkspaceMemberResponse> memberResponses = members.stream()
                .map(WorkspaceMemberResponse::from)
                .toList();
        
        return ResponseEntity.ok(new WorkspaceDetailResponse(
                WorkspaceResponse.from(workspace),
                memberResponses
        ));
    }

    @PutMapping("/{workspaceId}")
    @Operation(summary = "Update workspace")
    public ResponseEntity<WorkspaceResponse> updateWorkspace(
            @PathVariable Long workspaceId,
            @RequestBody UpdateWorkspaceRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        Workspace workspace = workspaceService.updateWorkspace(workspaceId, request.name(), currentUser);
        return ResponseEntity.ok(WorkspaceResponse.from(workspace));
    }

    @DeleteMapping("/{workspaceId}")
    @Operation(summary = "Delete workspace")
    public ResponseEntity<Void> deleteWorkspace(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        workspaceService.deleteWorkspace(workspaceId, currentUser);
        return ResponseEntity.noContent().build();
    }

    // Member management endpoints
    @GetMapping("/{workspaceId}/members")
    @Operation(summary = "Get workspace members")
    public ResponseEntity<List<WorkspaceMemberResponse>> getMembers(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        workspaceService.getMembership(workspaceId, currentUser.getId());
        
        List<WorkspaceMember> members = workspaceService.getWorkspaceMembers(workspaceId);
        List<WorkspaceMemberResponse> responses = members.stream()
                .map(WorkspaceMemberResponse::from)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/{workspaceId}/members")
    @Operation(summary = "Add member to workspace")
    public ResponseEntity<WorkspaceMemberResponse> addMember(
            @PathVariable Long workspaceId,
            @RequestBody AddMemberRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        WorkspaceMember member = workspaceService.addMember(
                workspaceId, request.userId(), request.role(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(WorkspaceMemberResponse.from(member));
    }

    @PutMapping("/{workspaceId}/members/{userId}")
    @Operation(summary = "Update member role")
    public ResponseEntity<WorkspaceMemberResponse> updateMemberRole(
            @PathVariable Long workspaceId,
            @PathVariable Long userId,
            @RequestBody UpdateMemberRoleRequest request,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        WorkspaceMember member = workspaceService.updateMemberRole(
                workspaceId, userId, request.role(), currentUser);
        return ResponseEntity.ok(WorkspaceMemberResponse.from(member));
    }

    @DeleteMapping("/{workspaceId}/members/{userId}")
    @Operation(summary = "Remove member from workspace")
    public ResponseEntity<Void> removeMember(
            @PathVariable Long workspaceId,
            @PathVariable Long userId,
            @AuthenticationPrincipal OAuth2User principal) {
        User currentUser = getCurrentUser(principal);
        workspaceService.removeMember(workspaceId, userId, currentUser);
        return ResponseEntity.noContent().build();
    }

    private User getCurrentUser(OAuth2User principal) {
        if (principal == null) {
            throw new CommonException(ErrorCode.USER_NOT_EXIST);
        }
        // Use oauthId (principal.getName()) instead of email since GitHub may not provide email
        String oauthId = principal.getName();
        return userService.findByOauthId(oauthId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));
    }
}

