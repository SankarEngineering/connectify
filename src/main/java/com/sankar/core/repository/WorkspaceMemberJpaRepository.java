package com.sankar.core.repository;

import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.model.enums.WorkspaceRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkspaceMemberJpaRepository extends JpaRepository<WorkspaceMember, Long> {

    List<WorkspaceMember> findByWorkspaceId(Long workspaceId);

    List<WorkspaceMember> findByUserId(Long userId);

    Optional<WorkspaceMember> findByWorkspaceIdAndUserId(Long workspaceId, Long userId);

    @Query("SELECT wm FROM WorkspaceMember wm WHERE wm.workspace.id = :workspaceId AND wm.user.id IN :userIds")
    List<WorkspaceMember> findByWorkspaceIdAndUserIds(Long workspaceId, List<Long> userIds);

    boolean existsByWorkspaceIdAndUserId(Long workspaceId, Long userId);

    List<WorkspaceMember> findByWorkspaceIdAndRole(Long workspaceId, WorkspaceRole role);

    void deleteByWorkspaceIdAndUserId(Long workspaceId, Long userId);
}

