package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.MessagesEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaMessageRepository extends JpaRepository<MessagesEntity, Long> {

    @Query(
            """
                    SELECT m FROM MessagesEntity m 
                    WHERE (m.user.id = :userId AND m.to.id = :toUserId) 
                       OR (m.user.id = :toUserId AND m.to.id = :userId)
                    ORDER BY m.createdTime DESC
                    """
    )
    Page<MessagesEntity> getMessages(
            Pageable pageable,
            @Param("userId") long userId,
            @Param("toUserId") long toUserId
    );

    @Query("""
        SELECT m FROM MessagesEntity m where m.clientId=:clientId
        """)
    MessagesEntity getMessageByClientId(@Param("clientId") String clientId);

}
