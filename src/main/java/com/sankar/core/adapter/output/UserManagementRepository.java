package com.sankar.core.adapter.output;

import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.repository.JpaUserRepository;
import com.sankar.core.domain.dto.request.UserCreationRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.port.output.UserManagementPort;
import org.springframework.stereotype.Repository;

@Repository
public class UserManagementRepository implements UserManagementPort {

    final JpaUserRepository userRepository;

    public UserManagementRepository(JpaUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public boolean isEmailExist(String email) {
        return userRepository.existsByEmail(email);
    }

    @Override
    public UserCreationResponse saveUser(UserCreationRequest userCreationRequest) {
        UserEntity userEntity = toUserEntity(userCreationRequest);
        UserEntity save = userRepository.save(userEntity);
        return toUserEntity(save);
    }

    @Override
    public String getPasswordByEmail(String email) {
        UserEntity user = userRepository.getUserByEmail(email);
        return user != null ? user.getPassword_hash() : null;
    }

    public UserEntity toUserEntity(UserCreationRequest userCreationRequest) {
        return new UserEntity(userCreationRequest.getFirstName(), userCreationRequest.getLastName(),
                userCreationRequest.getEmail(), false, userCreationRequest.getPassword());
    }

    public UserCreationResponse toUserEntity(UserEntity userEntity) {
        return new UserCreationResponse(userEntity.getId(),userEntity.getFirstName(), userEntity.getLastName(),
                userEntity.getEmail(), userEntity.getCreatedTime());
    }

    public UserEntity getUserByEmail(String email) {
        return userRepository.getUserByEmail(email);
    }
}
