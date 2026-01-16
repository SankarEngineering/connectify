package com.sankar.core.domain.port.output;

import org.springframework.scheduling.annotation.Async;

public interface EmailPort {


    void sendUserCreationEmail(String email, String userName, int randomSixDigit);

    void sendResetPasswordEmail(String email, String userName, int randomSixDigit);
}
