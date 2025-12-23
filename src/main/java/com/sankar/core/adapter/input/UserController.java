package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.request.UserLoginRequest;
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
    public ResponseEntity<UserCreationResponse> signup(@RequestBody UserCreationRequest userCreationRequest) {
        UserCreationResponse userCreationResponse = userManagementUseCase.createUser(userCreationRequest);
        return ResponseEntity.ok(userCreationResponse);
    }

    @PostMapping("/login")
    @Operation(summary = "User login", description = "Authenticates a user and returns a JWT token")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Login successful"),
            @ApiResponse(responseCode = "401", description = "Invalid credentials")
    })
    public ResponseEntity<UserLoginResponse> login(@RequestBody UserLoginRequest userLoginRequest) {
        UserLoginResponse userLoginResponse = userManagementUseCase.login(userLoginRequest);
        return ResponseEntity.ok(userLoginResponse);
    }


    @GetMapping("/me")
    public ResponseEntity<UserInfoResponse> userInfo(){
        return ResponseEntity.ok(userManagementUseCase.getUserInfo());
    }


}
