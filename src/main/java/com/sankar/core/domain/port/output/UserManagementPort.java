package com.sankar.core.domain.port.output;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;

public interface UserManagementPort {

    boolean isEmailExist(String email);

    UserCreationResponse saveUser(UserDtoRequest.UserCreationRequest userCreationRequest, int randomSixDigit);

    UserEntity saveUserInternal(UserDtoRequest.UserCreationRequest userCreationRequest, int randomOtp);

    String getPasswordByEmail(String email);

    UserEntity getUserByEmail(String email);

    void setUserActive(UserEntity user);

    void resetPassword(UserEntity user, String hashPassword);

    void saveUser(UserEntity currentUser);
}
