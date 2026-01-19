package com.sankar.core.domain.port.input;

import com.sankar.core.domain.dto.TokenStatus;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserInfoResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;

public interface UserManagementUseCase {

    UserCreationResponse createUser(UserDtoRequest.UserCreationRequest userCreationRequest);

    void resendVerificationCode(String email);

    TokenStatus verifyOtp(String otp, String email);

    TokenStatus forgetPasswordOtpVerification(String otp, String email, String password);

    Boolean resetPassword(String password, String currentPassword);

    void forgetPasswordRequest(String email);

    UserLoginResponse login(UserDtoRequest.UserLoginRequest userLoginRequest);

    UserInfoResponse getUserInfo();
}
