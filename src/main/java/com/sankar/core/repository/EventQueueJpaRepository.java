package com.sankar.core.repository;

import com.sankar.core.entity.EventQueue;
import com.sankar.core.model.enums.EventQueueStatus;
import com.sankar.core.model.enums.EventQueueType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface EventQueueJpaRepository extends JpaRepository<EventQueue, Long> {

    @Query("SELECT e FROM EventQueue e WHERE e.eventType = :eventType AND e.status = :status ORDER BY e.createdAt ASC LIMIT :limit")
    List<EventQueue> findByTypeAndStatus(
            @Param("eventType") EventQueueType eventType,
            @Param("status") EventQueueStatus status,
            @Param("limit") int limit
    );

    @Query("SELECT COUNT(e) FROM EventQueue e WHERE e.eventType = :eventType AND e.status = :status")
    long countByTypeAndStatus(
            @Param("eventType") EventQueueType eventType,
            @Param("status") EventQueueStatus status
    );

    @Modifying
    @Query("UPDATE EventQueue e SET e.status = 'PENDING' WHERE e.eventType = :eventType AND e.status = 'FAILED' AND e.retryCount < e.maxRetries AND e.nextRetryAt <= :now")
    int markRetryableAsPending(
            @Param("eventType") EventQueueType eventType,
            @Param("now") OffsetDateTime now
    );

    @Modifying
    @Query("DELETE FROM EventQueue e WHERE e.status = 'COMPLETED' AND e.processedAt < :before")
    int deleteCompletedBefore(@Param("before") OffsetDateTime before);

    List<EventQueue> findByReferenceTypeAndReferenceId(String referenceType, Long referenceId);
}

