package com.sankar.core.adapter;

import com.sankar.core.domain.exception.CommonException;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Global exception handler for the application.
 * Centralizes error response formatting and HTTP status code handling.
 */
@ControllerAdvice
public class GlobalExceptionHandler {

    @Hidden
    @ExceptionHandler(CommonException.class)
    public ResponseEntity<Map<String, Object>> handleCommonException(CommonException ex) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("code", ex.getCode() != null ? ex.getCode() : "ERROR");
        errorResponse.put("message", ex.getMessage());
        errorResponse.put("timestamp", LocalDateTime.now());
        
        // Use the HTTP status from the exception, which comes from the ErrorCode
        return ResponseEntity
                .status(ex.getHttpStatus())
                .body(errorResponse);
    }
}

