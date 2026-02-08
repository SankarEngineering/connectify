package com.sankar.core.dto;

import com.sankar.core.entity.InviteLink;
import com.sankar.core.model.enums.WorkspaceRole;

import java.util.List;

public class InviteLinkDTOs {

    // Request DTOs
    public record CreateInviteLinkRequest(
            WorkspaceRole role,
            Integer maxUses,
            Integer expiresInDays
    ) {}

    // Response DTOs
    public record InviteLinkResponse(
            Long id,
            Long workspaceId,
            String workspaceName,
            String token,
            WorkspaceRole role,
            Long createdById,
            String createdByName,
            Integer maxUses,
            Integer useCount,
            String expiresAt,
            Boolean isActive,
            String createdAt
    ) {
        public static InviteLinkResponse from(InviteLink link) {
            return new InviteLinkResponse(
                    link.getId(),
                    link.getWorkspace().getId(),
                    link.getWorkspace().getName(),
                    link.getToken(),
                    link.getRole(),
                    link.getCreatedBy().getId(),
                    link.getCreatedBy().getDisplayName(),
                    link.getMaxUses(),
                    link.getUseCount(),
                    link.getExpiresAt() != null ? link.getExpiresAt().toString() : null,
                    link.getIsActive(),
                    link.getCreatedAt() != null ? link.getCreatedAt().toString() : null
            );
        }
    }

    // Public info response (for preview before joining)
    public record InviteLinkInfoResponse(
            String workspaceName,
            WorkspaceRole role,
            Boolean isValid
    ) {
        public static InviteLinkInfoResponse from(InviteLink link) {
            return new InviteLinkInfoResponse(
                    link.getWorkspace().getName(),
                    link.getRole(),
                    link.isValid()
            );
        }
    }

    public record InviteLinkListResponse(
            List<InviteLinkResponse> inviteLinks
    ) {}

    public record JoinViaLinkResponse(
            Long workspaceId,
            String workspaceName,
            WorkspaceRole role
    ) {}
}

