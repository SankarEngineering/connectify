package com.sankar.core.repository;

import com.sankar.core.entity.EmailQueue;
import com.sankar.core.model.enums.EmailQueueStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface EmailQueueJpaRepository extends JpaRepository<EmailQueue, Long> {

    @Query("SELECT e FROM EmailQueue e WHERE e.status = :status ORDER BY e.createdAt ASC LIMIT :limit")
    List<EmailQueue> findTopByStatusOrderByCreatedAtAsc(
            @Param("status") EmailQueueStatus status,
            @Param("limit") int limit
    );

    @Query("SELECT COUNT(e) FROM EmailQueue e WHERE e.status = :status")
    long countByStatus(@Param("status") EmailQueueStatus status);

    @Query("SELECT e FROM EmailQueue e WHERE e.status = 'FAILED' AND e.retryCount < e.maxRetries AND e.nextRetryAt <= :now ORDER BY e.nextRetryAt ASC LIMIT :limit")
    List<EmailQueue> findRetryableEmails(
            @Param("now") OffsetDateTime now,
            @Param("limit") int limit
    );

    @Modifying
    @Query("UPDATE EmailQueue e SET e.status = 'PENDING' WHERE e.status = 'FAILED' AND e.retryCount < e.maxRetries AND e.nextRetryAt <= :now")
    int markRetryableAsPending(@Param("now") OffsetDateTime now);

    @Modifying
    @Query("DELETE FROM EmailQueue e WHERE e.status = 'COMPLETED' AND e.processedAt < :before")
    int deleteCompletedBefore(@Param("before") OffsetDateTime before);
}

