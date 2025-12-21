package com.sankar.core.adapter.output.service;

import com.sankar.core.domain.port.output.EmailPort;
import org.springframework.stereotype.Component;

@Component
public class EmailService implements EmailPort {
    @Override
    public void sendUserCreationEmail(String email) {

    }
}
