package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.port.input.TokenManagementUseCase;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/token")
public class TokenController {

    final TokenManagementUseCase tokenManagementUseCase;

    public TokenController(TokenManagementUseCase tokenManagementUseCase) {
        this.tokenManagementUseCase = tokenManagementUseCase;
    }

    @GetMapping("/refresh")
    public ResponseEntity<UserLoginResponse> refreshToken(@RequestParam(name = "token") String token){
        UserLoginResponse userLoginResponse=tokenManagementUseCase.refreshToken(token);
        return ResponseEntity.ok(userLoginResponse);
    }
}
