package com.sankar.core.domain.service;

import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.util.SecurityUtil;
import com.sankar.core.adapter.util.UserUtil;
import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserInfoResponse;
import com.sankar.core.domain.exception.CommonException;
import com.sankar.core.domain.exception.ErrorCode;
import com.sankar.core.domain.port.input.UserManagementUseCase;
import com.sankar.core.domain.port.output.EmailPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.logging.Logger;


public class UserManagementService implements UserManagementUseCase {

    private static final Logger logger = Logger.getLogger(UserManagementService.class.getName());
    private final PasswordEncoder passwordEncoder;
    private final UserManagementPort managementPort;
    private final EmailPort emailPort;


    public UserManagementService(PasswordEncoder passwordEncoder, UserManagementPort managementPort, EmailPort emailPort) {
        this.passwordEncoder = passwordEncoder;
        this.managementPort = managementPort;
        this.emailPort = emailPort;
    }

    @Override
    public UserCreationResponse createUser(UserCreationRequest userCreationRequest) {
        String email = userCreationRequest.getEmail();
        if (managementPort.isEmailExist(email)) {
            throw new CommonException(ErrorCode.USER_ALREADY_EXISTS);
        }
        String encodedPassword = passwordEncoder.encode(userCreationRequest.getPassword());
        userCreationRequest.setPassword(encodedPassword);
        UserCreationResponse userCreationResponse = managementPort.saveUser(userCreationRequest);
        emailPort.sendUserCreationEmail(userCreationResponse.email());
        return userCreationResponse;
    }



    @Override
    public UserInfoResponse getUserInfo() {
        OrganizationUserEntity currentOrganization = SecurityUtil.getCurrentOrganizationUser();
        if (currentOrganization == null) {
            throw new CommonException(ErrorCode.ORGANIZATION_NO_EXIST);
        }
        UserCreationResponse userEntity = UserUtil.toUserEntity(currentOrganization.getUser());
        UserInfoResponse userInfoResponse=new UserInfoResponse();
        userInfoResponse.setUser(userEntity);
        userInfoResponse.setOrgId(currentOrganization.getId());
        userInfoResponse.setOrgName(currentOrganization.getOrganization().getName());
        userInfoResponse.setOrgType(currentOrganization.getOrganization().getType());
        userInfoResponse.setRole(currentOrganization.getRole());
        return userInfoResponse;
    }






}
