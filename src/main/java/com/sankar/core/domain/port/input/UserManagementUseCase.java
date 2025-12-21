package com.sankar.core.domain.port.input;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.request.UserLoginRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserInfoResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;
import org.jspecify.annotations.Nullable;

public interface UserManagementUseCase {

    UserCreationResponse createUser(UserCreationRequest userCreationRequest);

    UserLoginResponse login(UserLoginRequest userLoginRequest);

    UserInfoResponse getUserInfo();
}
