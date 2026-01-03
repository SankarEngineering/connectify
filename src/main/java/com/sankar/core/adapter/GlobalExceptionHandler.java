package com.sankar.core.adapter;

import com.sankar.core.domain.exception.CommonException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Global exception handler for the application.
 * Centralizes error response formatting and HTTP status code handling.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // Handles your custom business exceptions
    @ExceptionHandler(CommonException.class)
    public ResponseEntity<Map<String, Object>> handleCommonException(CommonException ex) {
        return buildResponse(ex.getHttpStatus(), ex.getCode(), ex.getMessage());
    }

    // Handles unexpected system errors (500 Internal Server Error)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneralException(Exception ex) {
        log.error("error",ex);
        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR", "An unexpected error occurred");
    }

    private ResponseEntity<Map<String, Object>> buildResponse(HttpStatus status, String code, String message) {
        Map<String, Object> body = new LinkedHashMap<>(); // LinkedHashMap keeps the order of keys
        body.put("timestamp", ZonedDateTime.now(ZoneOffset.UTC).toString());
        body.put("status", status.value());
        body.put("code", code != null ? code : "ERROR");
        body.put("message", message);

        return new ResponseEntity<>(body, status);
    }
}
