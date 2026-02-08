package com.sankar.core.service;

import com.sankar.core.entity.Invite;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.InviteStatus;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.InviteJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InviteService {

    private final InviteJpaRepository inviteRepository;
    private final WorkspaceService workspaceService;
    private final WorkspaceMemberJpaRepository memberRepository;
    private final UserJpaRepository userRepository;

    @Transactional
    public Invite createInvite(Long workspaceId, String email, Integer expiresInDays, User inviter) {
        // Validate inviter has permission
        workspaceService.getMembership(workspaceId, inviter.getId());

        // Check if invite already exists
        if (inviteRepository.existsByWorkspaceIdAndEmail(workspaceId, email)) {
            throw new CommonException(ErrorCode.INVITE_ALREADY_EXISTS);
        }

        // Check if user is already a member
        userRepository.findByEmail(email).ifPresent(user -> {
            if (workspaceService.isMember(workspaceId, user.getId())) {
                throw new CommonException(ErrorCode.USER_ALREADY_MEMBER);
            }
        });

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        OffsetDateTime expiresAt = expiresInDays != null
                ? OffsetDateTime.now().plusDays(expiresInDays)
                : OffsetDateTime.now().plusDays(7); // Default 7 days

        Invite invite = Invite.builder()
                .workspace(workspace)
                .email(email)
                .invitedBy(inviter)
                .status(InviteStatus.PENDING)
                .expiresAt(expiresAt)
                .build();

        return inviteRepository.save(invite);
    }

    public Invite getInviteById(Long inviteId) {
        return inviteRepository.findById(inviteId)
                .orElseThrow(() -> new CommonException(ErrorCode.INVITE_NOT_FOUND));
    }

    public List<Invite> getInvitesForWorkspace(Long workspaceId) {
        return inviteRepository.findByWorkspaceId(workspaceId);
    }

    public List<Invite> getPendingInvitesForWorkspace(Long workspaceId) {
        return inviteRepository.findByWorkspaceIdAndStatus(workspaceId, InviteStatus.PENDING);
    }

    public List<Invite> getPendingInvitesForEmail(String email) {
        return inviteRepository.findByEmailAndStatus(email, InviteStatus.PENDING);
    }

    public List<Invite> getInvitesForUser(User user) {
        return inviteRepository.findByEmail(user.getEmail());
    }

    @Transactional
    public Invite acceptInvite(Long inviteId, User user) {
        Invite invite = getInviteById(inviteId);

        validateInviteForUser(invite, user);

        // Add user to workspace
        WorkspaceMember member = WorkspaceMember.builder()
                .workspace(invite.getWorkspace())
                .user(user)
                .role(WorkspaceRole.MEMBER)
                .build();

        memberRepository.save(member);

        invite.setStatus(InviteStatus.ACCEPTED);
        return inviteRepository.save(invite);
    }

    @Transactional
    public Invite rejectInvite(Long inviteId, User user) {
        Invite invite = getInviteById(inviteId);

        validateInviteForUser(invite, user);

        invite.setStatus(InviteStatus.REJECTED);
        return inviteRepository.save(invite);
    }

    @Transactional
    public Invite cancelInvite(Long inviteId, User canceller) {
        Invite invite = getInviteById(inviteId);

        // Only the inviter or workspace admin/owner can cancel
        if (!invite.getInvitedBy().getId().equals(canceller.getId())) {
            workspaceService.getMembership(invite.getWorkspace().getId(), canceller.getId());
        }

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new CommonException(ErrorCode.INVITE_ALREADY_RESPONDED);
        }

        invite.setStatus(InviteStatus.CANCELLED);
        return inviteRepository.save(invite);
    }

    @Transactional
    public Invite resendInvite(Long inviteId, Integer expiresInDays, User resender) {
        Invite invite = getInviteById(inviteId);

        workspaceService.getMembership(invite.getWorkspace().getId(), resender.getId());

        OffsetDateTime newExpiresAt = expiresInDays != null
                ? OffsetDateTime.now().plusDays(expiresInDays)
                : OffsetDateTime.now().plusDays(7);

        invite.setExpiresAt(newExpiresAt);
        invite.setStatus(InviteStatus.PENDING);

        return inviteRepository.save(invite);
    }

    private void validateInviteForUser(Invite invite, User user) {
        if (!invite.getEmail().equalsIgnoreCase(user.getEmail())) {
            throw new CommonException(ErrorCode.INVITE_NOT_FOUND);
        }

        if (invite.getStatus() != InviteStatus.PENDING) {
            throw new CommonException(ErrorCode.INVITE_ALREADY_RESPONDED);
        }

        if (invite.getExpiresAt() != null && invite.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw new CommonException(ErrorCode.INVITE_EXPIRED);
        }
    }

    // Scheduled task to expire old invites
    @Scheduled(fixedDelay = 3600000) // Every hour
    @Transactional
    public void expireOldInvites() {
        inviteRepository.expireInvites(OffsetDateTime.now());
    }
}

