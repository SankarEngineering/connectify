package com.sankar.core.domain.exception;

public enum Exceptions {
    USER_ALREADY_EXISTS("10000", "User having this email already exist"),
    USER_NOT_EXIST("10001","User is not exist"),
    WRONG_EMAIL_PASSWORD("10002", "Email or password is wrong"),
    INVALID_TOKEN("10003", "Given token is invalid");

    final String code;
    final String message;

    Exceptions(String code, String message) {
        this.code = code;
        this.message = message;
    }
}
