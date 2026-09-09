package com.sankar.core.exception;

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
    USER_ALREADY_EXISTS("10000", "User with this email already exists", HttpStatus.CONFLICT),
    USER_NOT_EXIST("10001", "User does not exist", HttpStatus.UNAUTHORIZED),
    WRONG_EMAIL_PASSWORD("10002", "Email or password is incorrect", HttpStatus.UNAUTHORIZED),
    
    INVALID_TOKEN("11000", "Given token is invalid", HttpStatus.UNAUTHORIZED),
    
    ORGANIZATION_ALREADY_EXIST("12000", "An organization with the given name already exists", HttpStatus.CONFLICT),
    ORGANIZATION_NO_EXIST("12001","No organization exist for you" ,HttpStatus.BAD_REQUEST),
    UNABLE_TO_ADD_USER("12002", "Unable to create user in Organization ",HttpStatus.BAD_REQUEST),
    USER_IS_NOT_ACTIVE("12003","User is not active , verify user account" ,HttpStatus.BAD_REQUEST),

    // Workspace errors
    WORKSPACE_NOT_FOUND("13000", "Workspace not found", HttpStatus.NOT_FOUND),
    USER_ALREADY_MEMBER("13001", "User is already a member of this workspace", HttpStatus.CONFLICT),
    USER_NOT_MEMBER("13002", "User is not a member of this workspace", HttpStatus.FORBIDDEN),
    CANNOT_MODIFY_OWNER("13003", "Cannot modify the owner's role", HttpStatus.FORBIDDEN),
    CANNOT_REMOVE_OWNER("13004", "Cannot remove the workspace owner", HttpStatus.FORBIDDEN),
    INSUFFICIENT_PERMISSIONS("13005", "You do not have permission to perform this action", HttpStatus.FORBIDDEN),

    // Invite errors
    INVITE_NOT_FOUND("14000", "Invite not found", HttpStatus.NOT_FOUND),
    INVITE_ALREADY_EXISTS("14001", "An invite for this email already exists", HttpStatus.CONFLICT),
    INVITE_EXPIRED("14002", "This invite has expired", HttpStatus.GONE),
    INVITE_ALREADY_RESPONDED("14003", "This invite has already been responded to", HttpStatus.CONFLICT),
    INVALID_INVITE_RESPONSE("14004", "Invalid invite response", HttpStatus.BAD_REQUEST),

    // Invite link errors
    INVITE_LINK_NOT_FOUND("14100", "Invite link not found", HttpStatus.NOT_FOUND),
    INVITE_LINK_EXPIRED("14101", "This invite link has expired", HttpStatus.GONE),
    INVITE_LINK_MAX_USES_REACHED("14102", "This invite link has reached its maximum uses", HttpStatus.GONE),
    INVITE_LINK_INACTIVE("14103", "This invite link is no longer active", HttpStatus.GONE),

    // Preference errors
    PREFERENCES_NOT_FOUND("15000", "User preferences not found", HttpStatus.NOT_FOUND),

    // Username errors
    INVALID_USERNAME("16000", "Username must be 3-50 characters and contain only letters, numbers, and underscores", HttpStatus.BAD_REQUEST),
    USERNAME_ALREADY_EXISTS("16001", "This username is already taken", HttpStatus.CONFLICT),

    // Authentication errors
    EMAIL_ALREADY_EXISTS("16100", "An account with this email already exists", HttpStatus.CONFLICT),
    INVALID_CREDENTIALS("16101", "Invalid email or password", HttpStatus.UNAUTHORIZED),
    EMAIL_NOT_VERIFIED("16102", "Please verify your email before logging in", HttpStatus.FORBIDDEN),
    INVALID_VERIFICATION_CODE("16103", "Invalid or expired verification code", HttpStatus.BAD_REQUEST),
    EMAIL_ALREADY_VERIFIED("16104", "Email is already verified", HttpStatus.BAD_REQUEST),
    INVALID_RESET_CODE("16105", "Invalid or expired password reset code", HttpStatus.BAD_REQUEST),
    WEAK_PASSWORD("16106", "Password must be at least 8 characters long", HttpStatus.BAD_REQUEST),
    USE_OAUTH_LOGIN("16107", "This account uses social login. Please sign in with your social provider.", HttpStatus.BAD_REQUEST),
    NOT_AUTHENTICATED("16108", "You are not signed in", HttpStatus.UNAUTHORIZED),
    RATE_LIMITED("16109", "Too many attempts. Please wait and try again", HttpStatus.TOO_MANY_REQUESTS),

    // Channel errors
    CHANNEL_NOT_FOUND("17000", "Channel not found", HttpStatus.NOT_FOUND),
    CHANNEL_ALREADY_EXISTS("17001", "A channel with this name already exists", HttpStatus.CONFLICT),
    NOT_CHANNEL_MEMBER("17002", "You are not a member of this channel", HttpStatus.FORBIDDEN),
    CANNOT_LEAVE_CHANNEL("17003", "The last remaining member cannot leave this channel", HttpStatus.BAD_REQUEST),

    // Message errors
    MESSAGE_NOT_FOUND("18000", "Message not found", HttpStatus.NOT_FOUND),

    // Access errors
    ACCESS_DENIED("19000", "Access denied", HttpStatus.FORBIDDEN),
    USER_NOT_FOUND("19001", "User not found", HttpStatus.NOT_FOUND),

    // General errors
    NOT_FOUND("20000", "Resource not found", HttpStatus.NOT_FOUND),
    VALIDATION_ERROR("20001", "Validation error", HttpStatus.BAD_REQUEST),
    INTERNAL_ERROR("20002", "Internal server error", HttpStatus.INTERNAL_SERVER_ERROR);

    private final String code;
    private final String message;
    private final HttpStatus httpStatus;

    ErrorCode(String code, String message, HttpStatus httpStatus) {
        this.code = code;
        this.message = message;
        this.httpStatus = httpStatus;
    }

}
