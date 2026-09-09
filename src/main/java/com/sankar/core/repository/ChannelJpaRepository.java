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

    /**
     * Named channels a workspace member may see: every public channel in the org,
     * plus private {@code CHANNEL}/{@code ANNOUNCEMENT} rooms they belong to.
     * DMs and ad-hoc GROUPs are excluded (use {@code /api/chat/dm} and {@code /api/chat/group}).
     * <p>
     * Enum filters must be bind parameters. Hibernate 7 renders JPQL enum
     * literals as {@code 'DM'::ChannelType}, which PostgreSQL folds to type
     * {@code channeltype} — that type does not exist ({@code channel_type} does).
     * Bound {@code Types.OTHER} values are inferred from the column.
     */
    @Query("""
            SELECT c FROM Channel c
            WHERE c.workspace.id = :workspaceId
              AND c.type <> :dm
              AND c.type <> :groupType
              AND (c.isPrivate = false
                   OR EXISTS (SELECT m FROM ChannelMember m WHERE m.channel = c AND m.user.id = :userId))
            ORDER BY c.name ASC
            """)
    List<Channel> findVisibleNamedChannels(
            @Param("workspaceId") Long workspaceId,
            @Param("userId") Long userId,
            @Param("dm") ChannelType dm,
            @Param("groupType") ChannelType groupType);

    default List<Channel> findVisibleNamedChannels(Long workspaceId, Long userId) {
        return findVisibleNamedChannels(workspaceId, userId, ChannelType.DM, ChannelType.GROUP);
    }

    boolean existsByWorkspaceIdAndName(Long workspaceId, String name);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.user.id = :userId AND c.workspace.id = :workspaceId ORDER BY c.lastMessageAt DESC NULLS LAST")
    List<Channel> findRecentChannelsByMemberIdAndWorkspaceId(@Param("userId") Long userId, @Param("workspaceId") Long workspaceId);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.user.id = :userId AND c.type = :type AND c.workspace.id = :workspaceId ORDER BY c.lastMessageAt DESC NULLS LAST")
    List<Channel> findRecentChannelsByMemberIdAndTypeAndWorkspaceId(
            @Param("userId") Long userId,
            @Param("type") ChannelType type,
            @Param("workspaceId") Long workspaceId
    );

    @Query("""
            SELECT c FROM Channel c JOIN c.members m1 JOIN c.members m2
            WHERE c.type = :type AND c.workspace.id = :workspaceId
              AND m1.user.id = :userId1 AND m2.user.id = :userId2
            """)
    Optional<Channel> findDMChannelBetweenUsers(
            @Param("workspaceId") Long workspaceId,
            @Param("userId1") Long userId1,
            @Param("userId2") Long userId2,
            @Param("type") ChannelType type
    );

    default Optional<Channel> findDMChannelBetweenUsers(Long workspaceId, Long userId1, Long userId2) {
        return findDMChannelBetweenUsers(workspaceId, userId1, userId2, ChannelType.DM);
    }
}

