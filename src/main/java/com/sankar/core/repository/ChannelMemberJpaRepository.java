package com.sankar.core.repository;

import com.sankar.core.entity.ChannelMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ChannelMemberJpaRepository extends JpaRepository<ChannelMember, Long> {

    List<ChannelMember> findByChannelId(Long channelId);

    List<ChannelMember> findByUserId(Long userId);

    Optional<ChannelMember> findByChannelIdAndUserId(Long channelId, Long userId);

    boolean existsByChannelIdAndUserId(Long channelId, Long userId);

    void deleteByChannelIdAndUserId(Long channelId, Long userId);

    @Modifying
    @Query("UPDATE ChannelMember cm SET cm.lastReadAt = :lastReadAt, cm.unreadCount = 0 WHERE cm.channel.id = :channelId AND cm.user.id = :userId")
    void markAsRead(@Param("channelId") Long channelId, @Param("userId") Long userId, @Param("lastReadAt") OffsetDateTime lastReadAt);

    @Modifying
    @Query("""
            UPDATE ChannelMember cm
            SET cm.unreadCount = cm.unreadCount + 1
            WHERE cm.channel.id = :channelId
              AND cm.user.id != :senderId
              AND (cm.lastReadAt IS NULL OR cm.lastReadAt < :sentAt)
            """)
    void incrementUnreadCount(
            @Param("channelId") Long channelId,
            @Param("senderId") Long senderId,
            @Param("sentAt") OffsetDateTime sentAt
    );
}

