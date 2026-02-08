package com.sankar.core.dto;

import com.sankar.core.entity.Invite;
import com.sankar.core.model.enums.InviteStatus;

import java.util.List;

public class InviteDTOs {

    // Request DTOs
    public record CreateInviteRequest(
            String email,
            Integer expiresInDays
    ) {}

    public record RespondToInviteRequest(
            InviteStatus response  // ACCEPTED or REJECTED
    ) {}

    // Response DTOs
    public record InviteResponse(
            Long id,
            Long workspaceId,
            String workspaceName,
            String email,
            Long invitedById,
            String invitedByName,
            InviteStatus status,
            String expiresAt,
            String createdAt
    ) {
        public static InviteResponse from(Invite invite) {
            return new InviteResponse(
                    invite.getId(),
                    invite.getWorkspace().getId(),
                    invite.getWorkspace().getName(),
                    invite.getEmail(),
                    invite.getInvitedBy().getId(),
                    invite.getInvitedBy().getDisplayName(),
                    invite.getStatus(),
                    invite.getExpiresAt() != null ? invite.getExpiresAt().toString() : null,
                    invite.getCreatedAt() != null ? invite.getCreatedAt().toString() : null
            );
        }
    }

    public record InviteListResponse(
            List<InviteResponse> invites
    ) {}

    public record PendingInvitesResponse(
            List<InviteResponse> pendingInvites
    ) {}
}

