package com.sankar.core.domain.exception;

import lombok.Getter;

public class CommonException extends RuntimeException {
    @Getter
    private String code;
    private final String message;
    
    public CommonException(String message) {
        super(message);
        this.message = message;
    }
    
    public CommonException(Exceptions exceptions) {
        super(exceptions.message);
        this.code = exceptions.code;
        this.message = exceptions.message;
    }

    @Override
    public String getMessage() {
        return message != null ? message : super.getMessage();
    }
}
