package com.sankar.core.service;

import com.sankar.core.entity.InviteLink;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.InviteLinkJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InviteLinkService {

    private final InviteLinkJpaRepository inviteLinkRepository;
    private final WorkspaceService workspaceService;
    private final WorkspaceMemberJpaRepository memberRepository;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int TOKEN_LENGTH = 32; // 32 bytes = 43 chars in base64

    /**
     * Generate a unique token for invite links
     */
    private String generateToken() {
        byte[] bytes = new byte[TOKEN_LENGTH];
        SECURE_RANDOM.nextBytes(bytes);
        // Use URL-safe base64 encoding
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * Create a new invite link for a workspace
     */
    @Transactional
    public InviteLink createInviteLink(Long workspaceId, WorkspaceRole role, Integer maxUses, 
                                        Integer expiresInDays, User creator) {
        // Validate creator has permission (must be admin or owner)
        WorkspaceMember membership = workspaceService.getMembership(workspaceId, creator.getId());
        if (membership.getRole() == WorkspaceRole.MEMBER) {
            throw new CommonException(ErrorCode.INSUFFICIENT_PERMISSIONS);
        }

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        // Generate unique token
        String token;
        do {
            token = generateToken();
        } while (inviteLinkRepository.existsByToken(token));

        OffsetDateTime expiresAt = expiresInDays != null
                ? OffsetDateTime.now().plusDays(expiresInDays)
                : null; // null means never expires

        InviteLink inviteLink = InviteLink.builder()
                .workspace(workspace)
                .token(token)
                .role(role != null ? role : WorkspaceRole.MEMBER)
                .createdBy(creator)
                .maxUses(maxUses)
                .expiresAt(expiresAt)
                .build();

        return inviteLinkRepository.save(inviteLink);
    }

    /**
     * Get invite link by token
     */
    public InviteLink getByToken(String token) {
        return inviteLinkRepository.findByToken(token)
                .orElseThrow(() -> new CommonException(ErrorCode.INVITE_LINK_NOT_FOUND));
    }

    /**
     * Get invite link info (public - for preview before joining)
     */
    public InviteLink getInviteLinkInfo(String token) {
        InviteLink link = getByToken(token);
        validateInviteLink(link);
        return link;
    }

    /**
     * Get all invite links for a workspace
     */
    public List<InviteLink> getWorkspaceInviteLinks(Long workspaceId, User user) {
        // Validate user has permission
        workspaceService.getMembership(workspaceId, user.getId());
        return inviteLinkRepository.findByWorkspaceId(workspaceId);
    }

    /**
     * Get active invite links for a workspace
     */
    public List<InviteLink> getActiveWorkspaceInviteLinks(Long workspaceId, User user) {
        workspaceService.getMembership(workspaceId, user.getId());
        return inviteLinkRepository.findByWorkspaceIdAndIsActiveTrue(workspaceId);
    }

    /**
     * Join a workspace using an invite link token
     */
    @Transactional
    public WorkspaceMember joinViaInviteLink(String token, User user) {
        InviteLink link = getByToken(token);
        validateInviteLink(link);

        // Check if user is already a member
        if (workspaceService.isMember(link.getWorkspace().getId(), user.getId())) {
            throw new CommonException(ErrorCode.USER_ALREADY_MEMBER);
        }

        // Add user to workspace with the role specified in the invite link
        WorkspaceMember member = WorkspaceMember.builder()
                .workspace(link.getWorkspace())
                .user(user)
                .role(link.getRole())
                .build();

        memberRepository.save(member);

        // Increment use count
        link.incrementUseCount();
        inviteLinkRepository.save(link);

        return member;
    }

    /**
     * Deactivate an invite link
     */
    @Transactional
    public InviteLink deactivateInviteLink(Long linkId, User user) {
        InviteLink link = inviteLinkRepository.findById(linkId)
                .orElseThrow(() -> new CommonException(ErrorCode.INVITE_LINK_NOT_FOUND));

        // Validate user has permission (must be admin/owner or the creator)
        WorkspaceMember membership = workspaceService.getMembership(link.getWorkspace().getId(), user.getId());
        if (membership.getRole() == WorkspaceRole.MEMBER && 
            !link.getCreatedBy().getId().equals(user.getId())) {
            throw new CommonException(ErrorCode.INSUFFICIENT_PERMISSIONS);
        }

        link.setIsActive(false);
        return inviteLinkRepository.save(link);
    }

    /**
     * Delete an invite link
     */
    @Transactional
    public void deleteInviteLink(Long linkId, User user) {
        InviteLink link = inviteLinkRepository.findById(linkId)
                .orElseThrow(() -> new CommonException(ErrorCode.INVITE_LINK_NOT_FOUND));

        // Validate user has permission (must be admin/owner)
        WorkspaceMember membership = workspaceService.getMembership(link.getWorkspace().getId(), user.getId());
        if (membership.getRole() == WorkspaceRole.MEMBER) {
            throw new CommonException(ErrorCode.INSUFFICIENT_PERMISSIONS);
        }

        inviteLinkRepository.delete(link);
    }

    private void validateInviteLink(InviteLink link) {
        if (!link.getIsActive()) {
            throw new CommonException(ErrorCode.INVITE_LINK_INACTIVE);
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw new CommonException(ErrorCode.INVITE_LINK_EXPIRED);
        }
        if (link.getMaxUses() != null && link.getUseCount() >= link.getMaxUses()) {
            throw new CommonException(ErrorCode.INVITE_LINK_MAX_USES_REACHED);
        }
    }
}

