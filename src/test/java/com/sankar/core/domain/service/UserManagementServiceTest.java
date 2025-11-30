package com.sankar.core.domain.service;

import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.port.output.EmailPort;
import com.sankar.core.domain.port.output.UserManagementPort;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

@ExtendWith(MockitoExtension.class)
public class UserManagementServiceTest {

    @InjectMocks
    private UserManagementService userManagementService;

    @Mock
    private UserManagementPort userManagementPort;

    @Mock
    private EmailPort emailPort;

    @Test
    public void verifyUserCreationTest(){
        UserCreationRequest userCreationRequest = new UserCreationRequest(
                "sankar",
                "k",
                "sankar.k@gmail.com",
                "hello@Xyz"
        );
        
        UserCreationResponse mockResponse = new UserCreationResponse(
                1L,
                "sankar",
                "k",
                "sankar.k@gmail.com",
                LocalDateTime.now()
        );
        
        Mockito.when(userManagementPort.isEmailExist("sankar.k@gmail.com")).thenReturn(false);
        Mockito.when(userManagementPort.saveUser(Mockito.any(UserCreationRequest.class))).thenReturn(mockResponse);
        
        UserCreationResponse user = userManagementService.createUser(userCreationRequest);
        
        Assertions.assertNotNull(user);
    }

    @Test
    public void verifyPasswordEncrypted(){
        String password = "hello@Xyz";
        UserCreationRequest userCreationRequest = new UserCreationRequest(
                "sankar",
                "k",
                "sankar.k@gmail.com",
                password
        );
        
        UserCreationResponse mockResponse = new UserCreationResponse(
                1L,
                "sankar",
                "k",
                "sankar.k@gmail.com",
                LocalDateTime.now()
        );
        
        Mockito.when(userManagementPort.isEmailExist("sankar.k@gmail.com")).thenReturn(false);
        Mockito.when(userManagementPort.saveUser(Mockito.any(UserCreationRequest.class))).thenReturn(mockResponse);
        
        UserCreationResponse user = userManagementService.createUser(userCreationRequest);
        Assertions.assertNotEquals(password,userCreationRequest.getPassword());
    }

}