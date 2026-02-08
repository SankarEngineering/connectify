package com.sankar.core.repository;

import com.sankar.core.entity.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkspaceJpaRepository extends JpaRepository<Workspace, Long> {

    List<Workspace> findByCreatedById(Long userId);

    @Query("SELECT w FROM Workspace w JOIN w.members m WHERE m.user.id = :userId")
    List<Workspace> findWorkspacesByMemberId(@Param("userId") Long userId);
}

