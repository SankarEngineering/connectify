package com.sankar.core.domain.port.input;

import com.sankar.core.domain.dto.request.AddUserRequest;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.response.UserSearchResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;

public interface OrganizationManagementUseCase {

    ResponseEntity<?> register(OrgCreationRequest orgCreationRequest);

    ResponseEntity<?> getOrgByUser(Long userId);

    Page<UserSearchResponse> getOrgUsers(Pageable pageable, String search);

    boolean addOrgUser(AddUserRequest userId);

    ResponseEntity<?> removeUser(Long userId);

}
