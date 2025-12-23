package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaOrganizationUserRepository extends JpaRepository<OrganizationUserEntity, Long> {

}
