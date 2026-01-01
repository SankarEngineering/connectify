package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.EventOutbox;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface JpaEventRepository extends JpaRepository<EventOutbox, Long> {
    @Query(value = """
        SELECT * FROM event_outbox 
        WHERE processed = false 
        ORDER BY id ASC 
        LIMIT 10 
        FOR UPDATE SKIP LOCKED
        """, nativeQuery = true)
    List<EventOutbox> findNextAvailableMessages();
}
