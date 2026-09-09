package com.sankar.core.dto;

import com.sankar.core.dto.ChatDTOs.ChannelResponse;
import com.sankar.core.entity.ChannelMember;
import com.sankar.core.model.enums.WorkspaceRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * REST shapes for named channels (public/private) inside a workspace.
 * Message send/list stay on {@code /api/chat/**} — see {@link ChatDTOs}.
 */
public class ChannelDTOs {

    public record CreateChannelRequest(
            @NotBlank @Size(min = 1, max = 100) String name,
            boolean isPrivate,
            List<Long> memberIds
    ) {
        public CreateChannelRequest {
            memberIds = memberIds == null ? List.of() : List.copyOf(memberIds);
        }
    }

    public record AddChannelMemberRequest(
            @NotNull Long userId
    ) {}

    public record ChannelListResponse(
            List<ChannelResponse> channels
    ) {}

    public record ChannelMemberResponse(
            Long id,
            Long userId,
            String displayName,
            String username,
            String email,
            WorkspaceRole role,
            String joinedAt
    ) {
        public static ChannelMemberResponse from(ChannelMember member) {
            return new ChannelMemberResponse(
                    member.getId(),
                    member.getUser().getId(),
                    member.getUser().getDisplayName(),
                    member.getUser().getUsername(),
                    member.getUser().getEmail(),
                    member.getRole(),
                    member.getJoinedAt() != null ? member.getJoinedAt().toString() : null
            );
        }
    }
}
