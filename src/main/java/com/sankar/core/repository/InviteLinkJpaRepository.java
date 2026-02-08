package com.sankar.core.repository;

import com.sankar.core.entity.InviteLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InviteLinkJpaRepository extends JpaRepository<InviteLink, Long> {

    Optional<InviteLink> findByToken(String token);

    List<InviteLink> findByWorkspaceIdAndIsActiveTrue(Long workspaceId);

    List<InviteLink> findByWorkspaceId(Long workspaceId);

    boolean existsByToken(String token);
}

