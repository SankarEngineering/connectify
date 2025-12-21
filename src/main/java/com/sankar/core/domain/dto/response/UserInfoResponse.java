package com.sankar.core.domain.dto.response;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import lombok.Data;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
@Data
public class UserInfoResponse {
    UserCreationResponse user;
    String orgName;
    Long orgId;
    OrganizationEntity.OrgType orgType;
    OrganizationUserEntity.Role role;
}
