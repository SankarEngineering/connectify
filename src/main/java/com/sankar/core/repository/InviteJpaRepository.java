package com.sankar.core.repository;

import com.sankar.core.entity.Invite;
import com.sankar.core.model.enums.InviteStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface InviteJpaRepository extends JpaRepository<Invite, Long> {

    List<Invite> findByWorkspaceId(Long workspaceId);

    List<Invite> findByEmail(String email);

    Optional<Invite> findByWorkspaceIdAndEmail(Long workspaceId, String email);

    List<Invite> findByWorkspaceIdAndStatus(Long workspaceId, InviteStatus status);

    List<Invite> findByEmailAndStatus(String email, InviteStatus status);

    boolean existsByWorkspaceIdAndEmail(Long workspaceId, String email);

    @Modifying
    @Query("UPDATE Invite i SET i.status = :status WHERE i.id = :inviteId")
    void updateStatus(@Param("inviteId") Long inviteId, @Param("status") InviteStatus status);

    @Modifying
    @Query("UPDATE Invite i SET i.status = 'EXPIRED' WHERE i.expiresAt < :now AND i.status = 'PENDING'")
    void expireInvites(@Param("now") OffsetDateTime now);
}

