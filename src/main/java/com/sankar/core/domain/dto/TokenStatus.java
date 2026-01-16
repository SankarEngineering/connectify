package com.sankar.core.domain.dto;

public enum TokenStatus {
    EXPIRED("Token is expired."),
    SUCCESS("Token is matched"),
    NOT_MATCHED("Current token is not matched with generated");

    public final String message;
    TokenStatus(String message){
        this.message=message;
    }

}
