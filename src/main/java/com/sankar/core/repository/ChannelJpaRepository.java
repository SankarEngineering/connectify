package com.sankar.core.repository;

import com.sankar.core.entity.Channel;
import com.sankar.core.model.enums.ChannelType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChannelJpaRepository extends JpaRepository<Channel, Long> {

    List<Channel> findByWorkspaceId(Long workspaceId);

    Optional<Channel> findByWorkspaceIdAndName(Long workspaceId, String name);

    List<Channel> findByWorkspaceIdAndType(Long workspaceId, ChannelType type);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.user.id = :userId AND c.workspace.id = :workspaceId")
    List<Channel> findChannelsByMemberIdAndWorkspaceId(@Param("userId") Long userId, @Param("workspaceId") Long workspaceId);

    boolean existsByWorkspaceIdAndName(Long workspaceId, String name);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.user.id = :userId AND c.workspace.id = :workspaceId ORDER BY c.lastMessageAt DESC NULLS LAST")
    List<Channel> findRecentChannelsByMemberIdAndWorkspaceId(@Param("userId") Long userId, @Param("workspaceId") Long workspaceId);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.user.id = :userId AND c.type = :type AND c.workspace.id = :workspaceId ORDER BY c.lastMessageAt DESC NULLS LAST")
    List<Channel> findRecentChannelsByMemberIdAndTypeAndWorkspaceId(
            @Param("userId") Long userId,
            @Param("type") ChannelType type,
            @Param("workspaceId") Long workspaceId
    );

    @Query("SELECT c FROM Channel c JOIN c.members m1 JOIN c.members m2 WHERE c.type = 'DM' AND c.workspace.id = :workspaceId AND m1.user.id = :userId1 AND m2.user.id = :userId2")
    Optional<Channel> findDMChannelBetweenUsers(
            @Param("workspaceId") Long workspaceId,
            @Param("userId1") Long userId1,
            @Param("userId2") Long userId2
    );
}

