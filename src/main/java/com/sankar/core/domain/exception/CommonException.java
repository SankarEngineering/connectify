package com.sankar.core.domain.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Custom exception class for application-specific errors.
 * Includes error code, message, and HTTP status for proper API error responses.
 */
public class CommonException extends RuntimeException {
    @Getter
    private final String code;
    @Getter
    private final HttpStatus httpStatus;
    private final String message;

    /**
     * Creates an exception with just a message (defaults to BAD_REQUEST).
     * Use this constructor sparingly; prefer the ErrorCode-based constructor.
     */
    public CommonException(String message) {
        super(message);
        this.message = message;
        this.code = "ERROR";
        this.httpStatus = HttpStatus.BAD_REQUEST;
    }

    /**
     * Creates an exception from an ErrorCode enum value.
     * This is the preferred way to create exceptions as it ensures
     * consistent error codes, messages, and HTTP status codes.
     */
    public CommonException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.code = errorCode.getCode();
        this.message = errorCode.getMessage();
        this.httpStatus = errorCode.getHttpStatus();
    }

    @Override
    public String getMessage() {
        return message != null ? message : super.getMessage();
    }
}
