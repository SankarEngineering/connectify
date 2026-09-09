package com.sankar.core.service;

import com.sankar.core.dto.WorkspaceDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkspaceService {

    private final WorkspaceJpaRepository workspaceRepository;
    private final WorkspaceMemberJpaRepository memberRepository;
    private final UserJpaRepository userRepository;
    private final ChannelService channelService;

    @Transactional
    public Workspace createWorkspace(String name, User creator) {
        Workspace workspace = Workspace.builder()
                .name(name)
                .createdBy(creator)
                .build();

        workspace = workspaceRepository.save(workspace);

        // Add creator as OWNER
        WorkspaceMember ownerMember = WorkspaceMember.builder()
                .workspace(workspace)
                .user(creator)
                .role(WorkspaceRole.OWNER)
                .build();

        memberRepository.save(ownerMember);

        channelService.createDefaultGeneralChannel(workspace, creator);

        return workspace;
    }

    public Workspace getWorkspaceById(Long workspaceId) {
        return workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new CommonException(ErrorCode.WORKSPACE_NOT_FOUND));
    }

    public List<Workspace> getWorkspacesForUser(Long userId) {
        return workspaceRepository.findWorkspacesByMemberId(userId);
    }

    @Transactional
    public Workspace updateWorkspace(Long workspaceId, String name, User currentUser) {
        Workspace workspace = getWorkspaceById(workspaceId);
        validateUserHasRole(workspaceId, currentUser.getId(), WorkspaceRole.ADMIN, WorkspaceRole.OWNER);

        workspace.setName(name);
        return workspaceRepository.save(workspace);
    }

    @Transactional
    public void deleteWorkspace(Long workspaceId, User currentUser) {
        Workspace workspace = getWorkspaceById(workspaceId);
        validateUserHasRole(workspaceId, currentUser.getId(), WorkspaceRole.OWNER);

        workspaceRepository.delete(workspace);
    }

    public List<WorkspaceMember> getWorkspaceMembers(Long workspaceId) {
        return memberRepository.findByWorkspaceId(workspaceId);
    }

    @Transactional
    public WorkspaceMember addMember(Long workspaceId, Long userId, WorkspaceRole role, User currentUser) {
        validateUserHasRole(workspaceId, currentUser.getId(), WorkspaceRole.ADMIN, WorkspaceRole.OWNER);

        if (memberRepository.existsByWorkspaceIdAndUserId(workspaceId, userId)) {
            throw new CommonException(ErrorCode.USER_ALREADY_MEMBER);
        }

        Workspace workspace = getWorkspaceById(workspaceId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_EXIST));

        WorkspaceMember member = WorkspaceMember.builder()
                .workspace(workspace)
                .user(user)
                .role(role != null ? role : WorkspaceRole.MEMBER)
                .build();

        return memberRepository.save(member);
    }

    @Transactional
    public WorkspaceMember updateMemberRole(Long workspaceId, Long userId, WorkspaceRole newRole, User currentUser) {
        validateUserHasRole(workspaceId, currentUser.getId(), WorkspaceRole.ADMIN, WorkspaceRole.OWNER);

        WorkspaceMember member = memberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_MEMBER));

        // Cannot change owner role
        if (member.getRole() == WorkspaceRole.OWNER) {
            throw new CommonException(ErrorCode.CANNOT_MODIFY_OWNER);
        }

        member.setRole(newRole);
        return memberRepository.save(member);
    }

    @Transactional
    public void removeMember(Long workspaceId, Long userId, User currentUser) {
        validateUserHasRole(workspaceId, currentUser.getId(), WorkspaceRole.ADMIN, WorkspaceRole.OWNER);

        WorkspaceMember member = memberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_MEMBER));

        if (member.getRole() == WorkspaceRole.OWNER) {
            throw new CommonException(ErrorCode.CANNOT_REMOVE_OWNER);
        }

        memberRepository.delete(member);
    }

    public boolean isMember(Long workspaceId, Long userId) {
        return memberRepository.existsByWorkspaceIdAndUserId(workspaceId, userId);
    }

    public WorkspaceMember getMembership(Long workspaceId, Long userId) {
        return memberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_MEMBER));
    }

    private void validateUserHasRole(Long workspaceId, Long userId, WorkspaceRole... allowedRoles) {
        WorkspaceMember member = memberRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_MEMBER));

        for (WorkspaceRole role : allowedRoles) {
            if (member.getRole() == role) {
                return;
            }
        }
        throw new CommonException(ErrorCode.INSUFFICIENT_PERMISSIONS);
    }
}

