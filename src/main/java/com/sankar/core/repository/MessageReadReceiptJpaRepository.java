package com.sankar.core.repository;

import com.sankar.core.entity.MessageReadReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageReadReceiptJpaRepository extends JpaRepository<MessageReadReceipt, Long> {

    Optional<MessageReadReceipt> findByMessageIdAndUserId(Long messageId, Long userId);

    List<MessageReadReceipt> findByMessageId(Long messageId);

    @Query("SELECT COUNT(r) FROM MessageReadReceipt r WHERE r.message.id = :messageId")
    long countByMessageId(@Param("messageId") Long messageId);

    @Query("SELECT r.message.id FROM MessageReadReceipt r WHERE r.user.id = :userId AND r.message.channel.id = :channelId")
    List<Long> findReadMessageIdsByUserAndChannel(@Param("userId") Long userId, @Param("channelId") Long channelId);

    boolean existsByMessageIdAndUserId(Long messageId, Long userId);
}

