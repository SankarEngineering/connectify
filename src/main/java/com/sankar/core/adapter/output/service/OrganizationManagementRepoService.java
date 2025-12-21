package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.repository.JpaOrganizationRepository;
import com.sankar.core.adapter.output.repository.JpaOrganizationUserRepository;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.port.output.OrganizationManagementPort;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class OrganizationManagementRepoService implements OrganizationManagementPort {

    final JpaOrganizationUserRepository organizationUserRepository;

    final JpaOrganizationRepository organizationRepository;

    public OrganizationManagementRepoService(JpaOrganizationUserRepository organizationUserRepository, JpaOrganizationRepository organizationRepository) {
        this.organizationUserRepository = organizationUserRepository;
        this.organizationRepository = organizationRepository;
    }

    @Override
    public boolean isOrgAlreadyExists(String name) {
        return organizationRepository.existsByName(name);
    }

    @Override
    public Long saveOrg(OrgCreationRequest orgCreationRequest) {
        OrganizationEntity organizationEntity = new OrganizationEntity();
        organizationEntity.setType(orgCreationRequest.orgType());
        organizationEntity.setName(orgCreationRequest.name());
        organizationEntity.setCreatedBy(SecurityUtil.getCurrentUser());
        OrganizationEntity organization = organizationRepository.save(organizationEntity);
        OrganizationUserEntity organizationUserEntity = new OrganizationUserEntity();
        organizationUserEntity.setOrganization(organizationEntity);
        organizationUserEntity.setRole(OrganizationUserEntity.Role.SUPER_ADMIN);
        organizationUserEntity.setUser(SecurityUtil.getCurrentUser());
        organizationUserRepository.save(organizationUserEntity);
        return organization.getId();
    }

    @Override
    public ResponseEntity<?> getUserById(Long userId) {
       return null;
    }

    @Override
    public void saveOrgMember(OrganizationUserEntity organizationUserEntity) {
        organizationUserRepository.save(organizationUserEntity);
    }
}
