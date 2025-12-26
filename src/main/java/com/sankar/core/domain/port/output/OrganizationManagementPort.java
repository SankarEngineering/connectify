package com.sankar.core.domain.port.output;

import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;

public interface OrganizationManagementPort {
    boolean isOrgAlreadyExists(String name);

    Long saveOrg(OrgCreationRequest orgCreationRequest);

    ResponseEntity<?> getUserById(Long userId);

    void saveOrgMember(OrganizationUserEntity organizationUserEntity);

    Page<UserCreationResponse> getUsers(Pageable pageable, Long id);

}
