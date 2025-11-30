package com.sankar.core.domain.port.output;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;

public interface UserManagementPort {

    boolean isEmailExist(String email);

    UserCreationResponse saveUser(UserCreationRequest userCreationRequest);

    String getPasswordByEmail(String email);
}
