package com.sankar.core.domain.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Centralized error codes and messages for the application.
 * Each error code includes:
 * - A unique error code (for client-side error handling)
 * - A human-readable message
 * - An appropriate HTTP status code
 */
@Getter
public enum ErrorCode {
    // User-related errors (10xxx)
    USER_ALREADY_EXISTS("10000", "User with this email already exists", HttpStatus.CONFLICT),
    USER_NOT_EXIST("10001", "User does not exist", HttpStatus.UNAUTHORIZED),
    WRONG_EMAIL_PASSWORD("10002", "Email or password is incorrect", HttpStatus.UNAUTHORIZED),
    
    // Authentication/Authorization errors (11xxx)
    INVALID_TOKEN("11000", "Given token is invalid", HttpStatus.UNAUTHORIZED),
    
    // Organization-related errors (12xxx)
    ORGANIZATION_ALREADY_EXIST("12000", "An organization with the given name already exists", HttpStatus.CONFLICT),
    ORGANIZATION_NO_EXIST("12001","No organization exist for you" ,HttpStatus.BAD_REQUEST),
    UNABLE_TO_ADD_USER("12002", "Unable to create user in Organization ",HttpStatus.BAD_REQUEST),
    USER_IS_NOT_ACTIVE("12003","User is not active , verify user account" ,HttpStatus.BAD_REQUEST);

    private final String code;
    private final String message;
    private final HttpStatus httpStatus;

    ErrorCode(String code, String message, HttpStatus httpStatus) {
        this.code = code;
        this.message = message;
        this.httpStatus = httpStatus;
    }

}
