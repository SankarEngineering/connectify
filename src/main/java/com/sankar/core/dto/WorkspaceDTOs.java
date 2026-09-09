package com.sankar.core.dto;

import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.model.enums.WorkspaceRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class WorkspaceDTOs {

    // Request DTOs
    public record CreateWorkspaceRequest(
            @NotBlank @Size(min = 1, max = 100) String name
    ) {}

    public record UpdateWorkspaceRequest(
            @NotBlank @Size(min = 1, max = 100) String name
    ) {}

    public record AddMemberRequest(
            @NotNull Long userId,
            WorkspaceRole role
    ) {}

    public record UpdateMemberRoleRequest(
            WorkspaceRole role
    ) {}

    // Response DTOs
    public record WorkspaceResponse(
            Long id,
            String name,
            Long createdById,
            String createdByName,
            String createdAt
    ) {
        public static WorkspaceResponse from(Workspace workspace) {
            return new WorkspaceResponse(
                    workspace.getId(),
                    workspace.getName(),
                    workspace.getCreatedBy().getId(),
                    workspace.getCreatedBy().getDisplayName(),
                    workspace.getCreatedAt() != null ? workspace.getCreatedAt().toString() : null
            );
        }
    }

    public record WorkspaceMemberResponse(
            Long id,
            Long userId,
            String userDisplayName,
            String userEmail,
            WorkspaceRole role,
            String joinedAt
    ) {
        public static WorkspaceMemberResponse from(WorkspaceMember member) {
            return new WorkspaceMemberResponse(
                    member.getId(),
                    member.getUser().getId(),
                    member.getUser().getDisplayName(),
                    member.getUser().getEmail(),
                    member.getRole(),
                    member.getJoinedAt() != null ? member.getJoinedAt().toString() : null
            );
        }
    }

    public record WorkspaceDetailResponse(
            WorkspaceResponse workspace,
            List<WorkspaceMemberResponse> members
    ) {}

    public record WorkspaceListResponse(
            List<WorkspaceResponse> workspaces
    ) {}
}

