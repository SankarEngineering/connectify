package com.sankar.core.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "display_name", nullable = false, length = 100)
    private String displayName;

    @Column(unique = true, length = 255)
    private String email;

    @Column(unique = true, length = 50)
    private String username;

    @Column(name = "oauth_id", unique = true, length = 255)
    private String oauthId;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Column(name = "email_verified", nullable = false)
    @Builder.Default
    private Boolean emailVerified = false;

    @Column(name = "auth_provider", nullable = false, length = 20)
    @Builder.Default
    private String authProvider = "OAUTH";

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "is_online", nullable = false)
    @Builder.Default
    private Boolean isOnline = false;

    @Column(name = "last_seen")
    private OffsetDateTime lastSeen;

    /**
     * Check if user has completed their profile setup (has a username)
     */
    public boolean isProfileComplete() {
        return username != null && !username.isBlank();
    }

    public void setOnline(boolean online) {
        this.isOnline = online;
        if (!online) {
            this.lastSeen = OffsetDateTime.now();
        }
    }

    /**
     * Check if this user uses email/password authentication
     */
    public boolean isEmailAuthUser() {
        return "EMAIL".equals(authProvider);
    }

    /**
     * Check if this user uses OAuth authentication
     */
    public boolean isOAuthUser() {
        return "OAUTH".equals(authProvider);
    }
}

