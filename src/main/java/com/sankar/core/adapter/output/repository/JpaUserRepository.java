package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaUserRepository extends JpaRepository<UserEntity,Long> {

    boolean existsByEmail(String email);


    UserEntity getUserByEmail(String email);
}
