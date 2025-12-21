package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.port.input.TokenManagementUseCase;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
@Transactional
@RestController
@RequestMapping("/api/token")
public class TokenController {

    final TokenManagementUseCase tokenManagementUseCase;

    public TokenController(TokenManagementUseCase tokenManagementUseCase) {
        this.tokenManagementUseCase = tokenManagementUseCase;
    }

    @GetMapping("/refresh")
    public ResponseEntity<UserLoginResponse> refreshToken(@RequestParam(name = "token") String token) {
        UserLoginResponse userLoginResponse = tokenManagementUseCase.refreshToken(token);
        return ResponseEntity.ok(userLoginResponse);
    }
}
