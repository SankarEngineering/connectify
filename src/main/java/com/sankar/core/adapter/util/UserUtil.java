package com.sankar.core.adapter.util;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;

public class UserUtil {

    public static UserEntity toUserEntity(UserCreationRequest userCreationRequest) {
        return new UserEntity(userCreationRequest.getFirstName(), userCreationRequest.getLastName(),
                userCreationRequest.getEmail(), false, userCreationRequest.getPassword());
    }

    public static UserCreationResponse toUserEntity(UserEntity userEntity) {
        return new UserCreationResponse(userEntity.getId(), userEntity.getFirstName(), userEntity.getLastName(),
                userEntity.getEmail(), userEntity.getCreatedTime());
    }
}
