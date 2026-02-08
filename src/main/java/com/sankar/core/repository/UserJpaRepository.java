package com.sankar.core.repository;

import com.sankar.core.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserJpaRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByOauthId(String oauthId);

    Optional<User> findByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByOauthId(String oauthId);

    boolean existsByUsername(String username);
}

