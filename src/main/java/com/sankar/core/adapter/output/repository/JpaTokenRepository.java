package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.TokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface JpaTokenRepository extends JpaRepository<TokenEntity,Long> {


    @Query("""
            SELECT t FROM TokenEntity t WHERE t.user.email = :email and t.expiresAt > :now
            """)
    TokenEntity getTokenByEmail(String email, LocalDateTime now);
}
