package com.sankar.core.domain.dto.response;

import java.time.LocalDateTime;

public record UserCreationResponse(Long id,
                                   String firstName,
                                   String lastName,
                                   String email,
                                   LocalDateTime createdTime) {

}
