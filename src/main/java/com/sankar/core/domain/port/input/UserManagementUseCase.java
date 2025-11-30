package com.sankar.core.domain.port.input;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.request.UserLoginRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;

public interface UserManagementUseCase {

    UserCreationResponse createUser(UserCreationRequest userCreationRequest);

    UserLoginResponse login(UserLoginRequest userLoginRequest);

}
