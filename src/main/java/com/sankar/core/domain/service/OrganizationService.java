package com.sankar.core.domain.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.domain.dto.request.AddUserRequest;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserSearchResponse;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.ErrorCode;
import com.sankar.core.domain.port.input.OrganizationManagementUseCase;
import com.sankar.core.domain.port.output.OrganizationManagementPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;


public class OrganizationService implements OrganizationManagementUseCase {
    final OrganizationManagementPort organizationManagementPort;
    final UserManagementPort userManagementPort;
    final PasswordEncoder passwordEncoder;

    public OrganizationService(OrganizationManagementPort organizationManagementPort, UserManagementPort userManagementPort, PasswordEncoder passwordEncoder) {
        this.organizationManagementPort = organizationManagementPort;
        this.userManagementPort = userManagementPort;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public ResponseEntity<?> register(OrgCreationRequest orgCreationRequest) {
        if (organizationManagementPort.isOrgAlreadyExists(orgCreationRequest.name())) {
            throw new CommonException(ErrorCode.ORGANIZATION_ALREADY_EXIST);
        }
        Long orgId = organizationManagementPort.saveOrg(orgCreationRequest);
        return ResponseEntity.ok(orgId);
    }

    @Override
    public ResponseEntity<?> getOrgByUser(Long userId) {
        return null;
    }

    @Override
    public Page<UserSearchResponse> getOrgUsers(Pageable pageable, String search) {
        OrganizationEntity currentOrganization = SecurityUtil.getCurrentOrganization();
        return organizationManagementPort.getUsers(pageable,currentOrganization.getId(),search);
    }

    @Override
    public boolean addOrgUser(AddUserRequest addUserRequest) {
        OrganizationEntity currentOrganization = SecurityUtil.getCurrentOrganization();
        if (currentOrganization == null) {
            throw new CommonException(ErrorCode.ORGANIZATION_NO_EXIST);
        }
        UserCreationRequest user = new UserCreationRequest();
        user.setEmail(addUserRequest.email());
        user.setFirstName(addUserRequest.firstName());
        user.setPassword(passwordEncoder.encode(addUserRequest.password()));
        user.setLastName(addUserRequest.lastName());
        UserEntity createdUser = userManagementPort.saveUserInternal(user);
        if (createdUser.getId() == null) {
            throw new CommonException(ErrorCode.UNABLE_TO_ADD_USER);
        } else {
            OrganizationUserEntity organizationUserEntity = new OrganizationUserEntity();
            organizationUserEntity.setOrganization(currentOrganization);
            organizationUserEntity.setUser(createdUser);
            organizationUserEntity.setRole(OrganizationUserEntity.Role.MEMBER);
            organizationManagementPort.saveOrgMember(organizationUserEntity);
        }
        return true;
    }


    @Override
    public ResponseEntity<?> removeUser(Long userId) {
        return null;
    }

}
