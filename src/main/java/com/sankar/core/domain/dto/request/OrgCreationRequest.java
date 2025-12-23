package com.sankar.core.domain.dto.request;

import com.sankar.core.adapter.output.entity.OrganizationEntity;

public record OrgCreationRequest(String name, OrganizationEntity.OrgType orgType) {
}
