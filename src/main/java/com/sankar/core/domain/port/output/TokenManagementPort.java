package com.sankar.core.domain.port.output;

import java.time.LocalDateTime;

public interface TokenManagementPort {
    void storeToken(String email, String token, LocalDateTime localDateTime);

    String getTokenByUserEmail(String email);
}
