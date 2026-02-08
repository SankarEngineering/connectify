package com.sankar.core.repository;

import com.sankar.core.entity.MessageQueue;
import com.sankar.core.model.enums.MessageQueueStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageQueueJpaRepository extends JpaRepository<MessageQueue, Long> {

    List<MessageQueue> findByStatusOrderByCreatedAtAsc(MessageQueueStatus status);

    @Query("SELECT mq FROM MessageQueue mq WHERE mq.status = :status ORDER BY mq.createdAt ASC LIMIT :limit")
    List<MessageQueue> findTopByStatusOrderByCreatedAtAsc(
            @Param("status") MessageQueueStatus status,
            @Param("limit") int limit
    );

    Optional<MessageQueue> findByMessageId(Long messageId);

    @Query("SELECT COUNT(mq) FROM MessageQueue mq WHERE mq.status = :status")
    long countByStatus(@Param("status") MessageQueueStatus status);

    @Modifying
    @Query("UPDATE MessageQueue mq SET mq.status = :newStatus WHERE mq.status = :oldStatus AND mq.retryCount < :maxRetries")
    int updateStatusForRetry(
            @Param("oldStatus") MessageQueueStatus oldStatus,
            @Param("newStatus") MessageQueueStatus newStatus,
            @Param("maxRetries") int maxRetries
    );
}

