package com.sankar.core.controller;

import com.sankar.core.dto.WorkspaceDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.service.CurrentUserService;
import com.sankar.core.service.WorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
@RequiredArgsConstructor
@Tag(name = "Workspace", description = "Workspace (organization) management endpoints")
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final CurrentUserService currentUserService;

    @PostMapping
    @Operation(summary = "Create a new workspace")
    public ResponseEntity<WorkspaceResponse> createWorkspace(
            @Valid @RequestBody CreateWorkspaceRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        Workspace workspace = workspaceService.createWorkspace(request.name(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(WorkspaceResponse.from(workspace));
    }

    @GetMapping
    @Operation(summary = "Get all workspaces for current user")
    public ResponseEntity<WorkspaceListResponse> getMyWorkspaces() {
        User currentUser = currentUserService.requireVerifiedUser();
        List<Workspace> workspaces = workspaceService.getWorkspacesForUser(currentUser.getId());
        List<WorkspaceResponse> responses = workspaces.stream()
                .map(WorkspaceResponse::from)
                .toList();
        return ResponseEntity.ok(new WorkspaceListResponse(responses));
    }

    @GetMapping("/{workspaceId}")
    @Operation(summary = "Get workspace by ID")
    public ResponseEntity<WorkspaceDetailResponse> getWorkspace(@PathVariable Long workspaceId) {
        User currentUser = currentUserService.requireVerifiedUser();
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
            @Valid @RequestBody UpdateWorkspaceRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        Workspace workspace = workspaceService.updateWorkspace(workspaceId, request.name(), currentUser);
        return ResponseEntity.ok(WorkspaceResponse.from(workspace));
    }

    @DeleteMapping("/{workspaceId}")
    @Operation(summary = "Delete workspace")
    public ResponseEntity<Void> deleteWorkspace(@PathVariable Long workspaceId) {
        User currentUser = currentUserService.requireVerifiedUser();
        workspaceService.deleteWorkspace(workspaceId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{workspaceId}/members")
    @Operation(summary = "Get workspace members")
    public ResponseEntity<List<WorkspaceMemberResponse>> getMembers(@PathVariable Long workspaceId) {
        User currentUser = currentUserService.requireVerifiedUser();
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
            @Valid @RequestBody AddMemberRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        WorkspaceMember member = workspaceService.addMember(
                workspaceId, request.userId(), request.role(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(WorkspaceMemberResponse.from(member));
    }

    @PutMapping("/{workspaceId}/members/{userId}")
    @Operation(summary = "Update member role")
    public ResponseEntity<WorkspaceMemberResponse> updateMemberRole(
            @PathVariable Long workspaceId,
            @PathVariable Long userId,
            @RequestBody UpdateMemberRoleRequest request) {
        User currentUser = currentUserService.requireVerifiedUser();
        WorkspaceMember member = workspaceService.updateMemberRole(
                workspaceId, userId, request.role(), currentUser);
        return ResponseEntity.ok(WorkspaceMemberResponse.from(member));
    }

    @DeleteMapping("/{workspaceId}/members/{userId}")
    @Operation(summary = "Remove member from workspace")
    public ResponseEntity<Void> removeMember(
            @PathVariable Long workspaceId,
            @PathVariable Long userId) {
        User currentUser = currentUserService.requireVerifiedUser();
        workspaceService.removeMember(workspaceId, userId, currentUser);
        return ResponseEntity.noContent().build();
    }
}
