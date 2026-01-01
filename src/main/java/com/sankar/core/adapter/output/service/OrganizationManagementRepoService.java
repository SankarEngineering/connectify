package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.repository.JpaOrganizationRepository;
import com.sankar.core.adapter.output.repository.JpaOrganizationUserRepository;
import com.sankar.core.adapter.output.service.redis.KeyValueStore;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserSearchResponse;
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
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrganizationManagementRepoService implements OrganizationManagementPort {

    final JpaOrganizationUserRepository organizationUserRepository;

    final JpaOrganizationRepository organizationRepository;

    private final EntityManager entityManager;

    private final KeyValueStore keyValueStore;


    public OrganizationManagementRepoService(JpaOrganizationUserRepository organizationUserRepository, JpaOrganizationRepository organizationRepository, EntityManager entityManager, KeyValueStore keyValueStore) {
        this.organizationUserRepository = organizationUserRepository;
        this.organizationRepository = organizationRepository;
        this.entityManager = entityManager;
        this.keyValueStore = keyValueStore;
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
    public Page<UserSearchResponse> getUsers(Pageable pageable, Long orgId, String search) {
        String sql = """
                SELECT u.id, u.first_name, u.last_name, u.email 
                FROM users u
                JOIN organization_user ou ON ou.user_id = u.id
                JOIN organization o ON o.id = ou.organization_id
                WHERE o.id = :orgId 
                  AND u.id != :currentUserId 
                  AND (
                    u.first_name LIKE CONCAT('%', :search, '%') 
                    OR u.last_name LIKE CONCAT('%', :search, '%')
                    OR u.email LIKE CONCAT('%', :search, '%')
                  )
                """;

        if (search == null) {
            search = "";
        }

        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("orgId", orgId);
        query.setParameter("search", search);
        Long id = Objects.requireNonNull(SecurityUtil.getCurrentUser()).getId();
        query.setParameter("currentUserId", id);

        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        List<Object[]> rows = query.getResultList();
        List<UserSearchResponse> dtos = rows.stream()
                .map(row -> {
                    long userId = ((Number) row[0]).longValue();
                    boolean online = keyValueStore.sIsMember("online", String.valueOf(userId));
                    return new UserSearchResponse(
                            userId,
                            (String) row[1],
                            (String) row[2],
                            (String) row[3],
                            online
                    );
                })
                .collect(Collectors.toList());

        String countSql = """
                SELECT count(*)  FROM users u
                JOIN organization_user ou ON ou.user_id = u.id
                JOIN organization o ON o.id = ou.organization_id
                WHERE o.id = :orgId 
                  AND u.id != :currentUserId 
                  AND (
                    u.first_name LIKE CONCAT('%', :search, '%') 
                    OR u.last_name LIKE CONCAT('%', :search, '%')
                    OR u.email LIKE CONCAT('%', :search, '%')
                  )
                """;
        Query countQuery = entityManager.createNativeQuery(countSql);
        countQuery.setParameter("orgId", orgId); // BIND parameter here too
        countQuery.setParameter("search", search);
        countQuery.setParameter("currentUserId", id);
        long total = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(dtos, pageable, total);
    }
}
