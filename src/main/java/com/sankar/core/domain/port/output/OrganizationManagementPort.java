package com.sankar.core.domain.port.output;

import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import org.springframework.http.ResponseEntity;

public interface OrganizationManagementPort {
    boolean isOrgAlreadyExists(String name);

    Long saveOrg(OrgCreationRequest orgCreationRequest);

    ResponseEntity<?> getUserById(Long userId);

    void saveOrgMember(OrganizationUserEntity organizationUserEntity);
}
