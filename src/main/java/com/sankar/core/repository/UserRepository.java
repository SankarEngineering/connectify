package com.sankar.core.repository;

import com.sankar.core.components.CacheStore;
import com.sankar.core.entity.User;
import com.sankar.core.util.JsonUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.Duration;
import java.util.Optional;

@Repository
public class UserRepository {

    private final UserJpaRepository userJpaRepository;

    @Autowired
    CacheStore cacheStore;

    public UserRepository(UserJpaRepository userJpaRepository) {
        this.userJpaRepository = userJpaRepository;
    }

    public Optional<User> findUserByEmail(String email) {
        String userString = cacheStore.get("user:email:" + email);
        if (userString != null) {
            return Optional.of(JsonUtils.fromJson(userString, User.class));
        }

        Optional<User> user = userJpaRepository.findByEmail(email);
        user.ifPresent(u -> cacheStore.put("user:email:" + email, JsonUtils.toJson(u), Duration.ofHours(24)));
        return user;
    }

    public User createUser(User user) {
        User savedUser = userJpaRepository.save(user);
        cacheStore.put("user:email:" + savedUser.getEmail(), JsonUtils.toJson(savedUser), Duration.ofHours(24));
        return savedUser;
    }

    public Optional<User> findByOauthId(String oauthId) {
        return userJpaRepository.findByOauthId(oauthId);
    }

    public boolean existsByEmail(String email) {
        return userJpaRepository.existsByEmail(email);
    }

    public Optional<User> findById(Long id) {
        return userJpaRepository.findById(id);
    }
}
