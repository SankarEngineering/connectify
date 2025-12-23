package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaOrganizationRepository extends JpaRepository<OrganizationEntity, Long> {

    boolean existsByName(String name);



}
