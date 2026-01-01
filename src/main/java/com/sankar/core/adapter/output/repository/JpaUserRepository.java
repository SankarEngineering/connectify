package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaUserRepository extends JpaRepository<UserEntity, Long> {

    boolean existsByEmail(String email);


    @Query("SELECT u FROM UserEntity u WHERE LOWER(u.email) = LOWER(:email)")
    UserEntity getUserByEmail(@Param("email") String email);
}
