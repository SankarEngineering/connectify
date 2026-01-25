package com.sankar.core.config;

import com.sankar.core.adapter.output.service.MessageRepository;
import com.sankar.core.adapter.output.service.WebSocketNotificationService;
import com.sankar.core.adapter.output.service.pubsub.MessageProducer;
import com.sankar.core.domain.port.input.MessageUseCase;
import com.sankar.core.domain.port.input.OrganizationManagementUseCase;
import com.sankar.core.domain.port.input.TokenManagementUseCase;
import com.sankar.core.domain.port.input.UserManagementUseCase;
import com.sankar.core.domain.port.output.*;
import com.sankar.core.domain.service.MessageService;
import com.sankar.core.domain.service.OrganizationService;
import com.sankar.core.domain.service.TokenService;
import com.sankar.core.domain.service.UserManagementService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainServiceConfig {

    @Bean
    public TokenManagementUseCase tokenService(TokenManagementPort tokenManagementPort, JwtServicePort jwtServicePort) {
        return new TokenService(tokenManagementPort, jwtServicePort);
    }

    @Bean
    public UserManagementUseCase userManagementService(
            UserManagementPort userManagementPort,
            EmailPort emailPort,
            JwtServicePort jwtServicePort,
            TokenManagementPort tokenManagementPort) {
        return new UserManagementService(userManagementPort, emailPort, jwtServicePort, tokenManagementPort);
    }

    @Bean
    public OrganizationManagementUseCase organizationManagementUseCase(
            OrganizationManagementPort organizationManagementPort,
            UserManagementPort userManagementPort,EmailPort emailPort
    ){
        return new OrganizationService(organizationManagementPort,userManagementPort,emailPort);
    }

    @Bean
    public MessageUseCase messageUseCase(MessageProducer messageProducer, MessageRepository messagePort, WebSocketNotificationService webSocketNotificationService){
        return new MessageService(messageProducer, messagePort,webSocketNotificationService);
    }


}

