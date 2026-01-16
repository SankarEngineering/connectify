package com.sankar.core.adapter.util;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;

import java.util.Random;

public class UserUtil {

    public static UserEntity toUserEntity(UserDtoRequest.UserCreationRequest userCreationRequest) {
        return new UserEntity(userCreationRequest.getFirstName(), userCreationRequest.getLastName(),
                userCreationRequest.getEmail(), false, userCreationRequest.getPassword(),null,null);
    }

    public static UserCreationResponse toUserEntity(UserEntity userEntity) {
        return new UserCreationResponse(userEntity.getId(), userEntity.getFirstName(), userEntity.getLastName(),
                userEntity.getEmail(), userEntity.getCreatedTime());
    }

    public static int getRandomOtp(){
        Random random = new Random();
        return 100000 + random.nextInt(900000);
    }
}
