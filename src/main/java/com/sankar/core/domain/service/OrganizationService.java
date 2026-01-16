package com.sankar.core.domain.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.adapter.util.UserUtil;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.ErrorCode;
import com.sankar.core.domain.port.input.OrganizationManagementUseCase;
import com.sankar.core.domain.port.output.EmailPort;
import com.sankar.core.domain.port.output.OrganizationManagementPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import org.springframework.http.ResponseEntity;

import static com.sankar.core.domain.service.UserManagementService.hashPassword;

public class OrganizationService implements OrganizationManagementUseCase {
    final OrganizationManagementPort organizationManagementPort;
    final UserManagementPort userManagementPort;
    final EmailPort emailPort;

    public OrganizationService(OrganizationManagementPort organizationManagementPort, UserManagementPort userManagementPort, EmailPort emailPort) {
        this.organizationManagementPort = organizationManagementPort;
        this.userManagementPort = userManagementPort;
        this.emailPort = emailPort;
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
    public ResponseEntity<?> getOrgUsers() {
        return null;
    }

    @Override
    public boolean addOrgUser(UserDtoRequest.AddUserRequest addUserRequest) {
        OrganizationEntity currentOrganization = SecurityUtil.getCurrentOrganization();
        if (currentOrganization == null) {
            throw new CommonException(ErrorCode.ORGANIZATION_NO_EXIST);
        }
        UserDtoRequest.UserCreationRequest user = new UserDtoRequest.UserCreationRequest();
        user.setEmail(addUserRequest.email());
        user.setFirstName(addUserRequest.firstName());
        user.setPassword(hashPassword(addUserRequest.password()));
        user.setLastName(addUserRequest.lastName());
        int randomOtp = UserUtil.getRandomOtp();
        UserEntity createdUser = userManagementPort.saveUserInternal(user,randomOtp);
        if (createdUser.getId() == null) {
            throw new CommonException(ErrorCode.UNABLE_TO_ADD_USER);
        } else {
            OrganizationUserEntity organizationUserEntity = new OrganizationUserEntity();
            organizationUserEntity.setOrganization(currentOrganization);
            organizationUserEntity.setUser(createdUser);
            organizationUserEntity.setRole(OrganizationUserEntity.Role.MEMBER);
            organizationManagementPort.saveOrgMember(organizationUserEntity);
            emailPort.sendUserCreationEmail(addUserRequest.email(),addUserRequest.getUserName(),randomOtp);
        }
        return true;
    }


    @Override
    public ResponseEntity<?> removeUser(Long userId) {
        return null;
    }

}
