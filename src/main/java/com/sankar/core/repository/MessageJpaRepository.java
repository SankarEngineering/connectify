package com.sankar.core.repository;

import com.sankar.core.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MessageJpaRepository extends JpaRepository<Message, Long> {

    Page<Message> findByChannelIdOrderBySentAtDesc(Long channelId, Pageable pageable);

    List<Message> findByChannelIdAndSentAtAfterOrderBySentAtAsc(Long channelId, OffsetDateTime after);

    List<Message> findBySenderId(Long senderId);

    List<Message> findByReplyToId(Long messageId);

    @Query("SELECT m FROM Message m WHERE m.channel.id = :channelId AND m.sentAt > :after ORDER BY m.sentAt ASC")
    List<Message> findMessagesAfter(@Param("channelId") Long channelId, @Param("after") OffsetDateTime after);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.channel.id = :channelId AND m.sentAt > :after")
    long countMessagesAfter(@Param("channelId") Long channelId, @Param("after") OffsetDateTime after);

    @Query("SELECT m FROM Message m WHERE m.channel.id = :channelId " +
           "AND m.sender.id != :userId " +
           "AND m.id NOT IN (SELECT r.message.id FROM MessageReadReceipt r WHERE r.user.id = :userId)")
    List<Message> findUnreadMessagesInChannel(@Param("channelId") Long channelId, @Param("userId") Long userId);

    Optional<Message> findBySenderIdAndIdempotentKey(Long senderId, String idempotentKey);
}

