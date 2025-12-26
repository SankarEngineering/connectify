package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaOrganizationRepository extends JpaRepository<OrganizationEntity, Long> {

    boolean existsByName(String name);

}
