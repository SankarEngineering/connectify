package com.sankar.core.controller;

import com.sankar.core.model.UserDTO;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/user")
public class UserController {

    @GetMapping("/me")
    public UserDTO.UserResponse getUser(@AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) {
            // This will happen if security filter chain didn't authenticate properly
            return null;
        }
        String name = principal.getAttribute("name"); // or "login" for GitHub
        String email = principal.getAttribute("email");

        // Return your DTO here
        return new UserDTO.UserResponse(name, email, null);
    }

}
