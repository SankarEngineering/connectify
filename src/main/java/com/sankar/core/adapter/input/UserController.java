package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.TokenStatus;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.dto.response.UserInfoResponse;
import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.port.input.UserManagementUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;


@Transactional
@RestController
@RequestMapping("/api/user")
@Tag(name = "User Management", description = "APIs for user registration and authentication")
public class UserController {

    private final UserManagementUseCase userManagementUseCase;

    public UserController(UserManagementUseCase userManagementUseCase) {
        this.userManagementUseCase = userManagementUseCase;
    }

    @PostMapping("/signup")
    @Operation(summary = "Register a new user", description = "Creates a new user account with the provided information")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "User successfully created"),
            @ApiResponse(responseCode = "400", description = "Invalid input data"),
            @ApiResponse(responseCode = "409", description = "User already exists")
    })
    public ResponseEntity<UserCreationResponse> signup(@RequestBody UserDtoRequest.UserCreationRequest userCreationRequest) {
        UserCreationResponse userCreationResponse = userManagementUseCase.createUser(userCreationRequest);
        return ResponseEntity.ok(userCreationResponse);
    }

    @PostMapping("/login")
    @Operation(summary = "User login", description = "Authenticates a user and returns a JWT token")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Login successful"),
            @ApiResponse(responseCode = "401", description = "Invalid credentials")
    })
    public ResponseEntity<UserLoginResponse> login(@RequestBody UserDtoRequest.UserLoginRequest userLoginRequest) {
        UserLoginResponse userLoginResponse = userManagementUseCase.login(userLoginRequest);
        return ResponseEntity.ok(userLoginResponse);
    }


    @GetMapping("/me")
    public ResponseEntity<UserInfoResponse> userInfo() {
        return ResponseEntity.ok(userManagementUseCase.getUserInfo());
    }


    @GetMapping("/forget-password")
    public ResponseEntity<HashMap<String, String>> forgetPasswordMail(@RequestParam("email") String email) {
        userManagementUseCase.forgetPasswordRequest(email);
        HashMap<String, String> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "forget password link sent you email");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/forget-password")
    public ResponseEntity<HashMap<String, String>> forgetPasswordMail(@RequestBody UserDtoRequest.ForgetPassword forgetPassword) {
        userManagementUseCase.forgetPasswordOtpVerification(forgetPassword.otp(), forgetPassword.email(), forgetPassword.password());
        HashMap<String, String> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "forget password link sent you email");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-passowrd")
    public ResponseEntity<HashMap<String, String>> resetPassword(@RequestBody UserDtoRequest.ResetPassword resetPassword) {
        Boolean resetPasswordStatus = userManagementUseCase.resetPassword(resetPassword.password(), resetPassword.newPassword());
        HashMap<String, String> response = new HashMap<>();
        response.put("status", resetPasswordStatus ? "success" : "error");
        response.put("message", resetPasswordStatus ? "Reset password successful" : "Reset password request failed");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/activate/{email}/{otp}")
    public ResponseEntity<HashMap<String, String>> activateAccount(@PathVariable String otp, @PathVariable String email) {
        TokenStatus tokenStatus = userManagementUseCase.verifyOtp(otp, email);
        HashMap<String, String> response = new HashMap<>();
        response.put("status", tokenStatus.name().toLowerCase());
        response.put("message", tokenStatus.message);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/activate/{email}/resend")
    public ResponseEntity<HashMap<String, String>> resendActivateOtp(@PathVariable String email) {
        userManagementUseCase.resendVerificationCode(email);
        HashMap<String, String> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "sent otp to email");
        return ResponseEntity.ok(response);
    }


}
