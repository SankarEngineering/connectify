package com.sankar.core.domain.port.input;

import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import org.springframework.http.ResponseEntity;

public interface OrganizationManagementUseCase {

    ResponseEntity<?> register(OrgCreationRequest orgCreationRequest);

    ResponseEntity<?> getOrgByUser(Long userId);

    ResponseEntity<?> getOrgUsers();

    boolean addOrgUser(UserDtoRequest.AddUserRequest addUserRequest);

    ResponseEntity<?> removeUser(Long userId);

}
