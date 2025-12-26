package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.repository.JpaOrganizationRepository;
import com.sankar.core.adapter.output.repository.JpaOrganizationUserRepository;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.port.output.OrganizationManagementPort;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrganizationManagementRepoService implements OrganizationManagementPort {

    final JpaOrganizationUserRepository organizationUserRepository;

    final JpaOrganizationRepository organizationRepository;

    private final EntityManager entityManager;



    public OrganizationManagementRepoService(JpaOrganizationUserRepository organizationUserRepository, JpaOrganizationRepository organizationRepository, EntityManager entityManager) {
        this.organizationUserRepository = organizationUserRepository;
        this.organizationRepository = organizationRepository;
        this.entityManager = entityManager;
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

    @Override
    public Page<UserCreationResponse> getUsers(Pageable pageable, Long orgId) {
        String sql = """
            SELECT u.id, u.first_name, u.last_name, u.email 
            FROM users u
            JOIN organization_user ou ON ou.user_id = u.id
            JOIN organization o ON o.id = ou.organization_id
            WHERE o.id = :orgId
            """;

        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("orgId", orgId);

        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        List<Object[]> rows = query.getResultList();
        List<UserCreationResponse> dtos = rows.stream()
                .map(row -> new UserCreationResponse(
                        ((Number) row[0]).longValue(), // id
                        (String) row[1],               // first_name
                        (String) row[2],               // last_name
                        (String) row[3],               // email (Fixed: was using index 2 again)
                        null
                ))
                .collect(Collectors.toList());

        String countSql = "SELECT count(*) FROM organization_user WHERE organization_id = :orgId";
        Query countQuery = entityManager.createNativeQuery(countSql);
        countQuery.setParameter("orgId", orgId); // BIND parameter here too
        long total = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(dtos, pageable, total);
    }
}
