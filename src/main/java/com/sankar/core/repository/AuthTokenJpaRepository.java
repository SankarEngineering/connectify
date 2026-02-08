package com.sankar.core.repository;

import com.sankar.core.entity.AuthToken;
import com.sankar.core.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Optional;

/**
 * Repository for auth token operations.
 */
@Repository
public interface AuthTokenJpaRepository extends JpaRepository<AuthToken, Long> {

    /**
     * Find a valid token by token string and type.
     */
    @Query("SELECT t FROM AuthToken t WHERE t.token = :token AND t.tokenType = :tokenType " +
           "AND t.used = false AND t.expiresAt > :now")
    Optional<AuthToken> findValidToken(
            @Param("token") String token,
            @Param("tokenType") AuthToken.TokenType tokenType,
            @Param("now") OffsetDateTime now);

    /**
     * Find the latest token for a user and type.
     */
    Optional<AuthToken> findFirstByUserAndTokenTypeOrderByCreatedAtDesc(
            User user, AuthToken.TokenType tokenType);

    /**
     * Find token by user ID and type.
     */
    Optional<AuthToken> findByUserIdAndTokenType(Long userId, AuthToken.TokenType tokenType);

    /**
     * Delete all tokens for a user and type.
     */
    @Modifying
    @Query("DELETE FROM AuthToken t WHERE t.user.id = :userId AND t.tokenType = :tokenType")
    void deleteByUserIdAndTokenType(
            @Param("userId") Long userId,
            @Param("tokenType") AuthToken.TokenType tokenType);

    /**
     * Delete expired tokens (cleanup).
     */
    @Modifying
    @Query("DELETE FROM AuthToken t WHERE t.expiresAt < :now")
    int deleteExpiredTokens(@Param("now") OffsetDateTime now);

    /**
     * Check if a valid token exists for user and type.
     */
    @Query("SELECT COUNT(t) > 0 FROM AuthToken t WHERE t.user.id = :userId " +
           "AND t.tokenType = :tokenType AND t.used = false AND t.expiresAt > :now")
    boolean existsValidToken(
            @Param("userId") Long userId,
            @Param("tokenType") AuthToken.TokenType tokenType,
            @Param("now") OffsetDateTime now);
}

