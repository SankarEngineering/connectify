package com.sankar.core.adapter.output.service;

import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.repository.JpaOrganizationRepository;
import com.sankar.core.adapter.output.repository.JpaUserRepository;
import com.sankar.core.domain.dto.request.UserDtoRequest;
import com.sankar.core.domain.dto.response.UserCreationResponse;
import com.sankar.core.domain.port.output.UserManagementPort;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

import static com.sankar.core.adapter.util.UserUtil.toUserEntity;

@Repository
public class UserManagementRepositoryService implements UserManagementPort {

    final JpaUserRepository userRepository;
    final JpaOrganizationRepository organizationRepository;
    @PersistenceContext
    private EntityManager entityManager;

    public UserManagementRepositoryService(JpaUserRepository userRepository, JpaOrganizationRepository organizationRepository) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
    }

    @Override
    public boolean isEmailExist(String email) {
        return userRepository.existsByEmail(email);
    }

    @Override
    public UserCreationResponse saveUser(UserDtoRequest.UserCreationRequest userCreationRequest, int randomSixDigit) {
        UserEntity userEntity = toUserEntity(userCreationRequest);
        userEntity.setVerifyToken(String.valueOf(randomSixDigit));
        userEntity.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        UserEntity save = userRepository.save(userEntity);
        return toUserEntity(save);
    }

    @Override
    public UserEntity saveUserInternal(UserDtoRequest.UserCreationRequest userCreationRequest, int randomOtp) {
        UserEntity userEntity = toUserEntity(userCreationRequest);
        userEntity.setVerifyToken(String.valueOf(randomOtp));
        userEntity.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        return userRepository.save(userEntity);
    }

    @Override
    public String getPasswordByEmail(String email) {
        UserEntity user = userRepository.getUserByEmail(email);
        return user != null ? user.getPassword_hash() : null;
    }

    public UserEntity getUserByEmail(String email) {
        return userRepository.getUserByEmail(email);
    }

    @Override
    public void setUserActive(UserEntity user) {
        user.setActive(true);
        userRepository.save(user);
    }

    @Override
    public void resetPassword(UserEntity user, String hashPassword) {
        user.setPassword_hash(hashPassword);
        userRepository.save(user);
    }

    @Override
    public void saveUser(UserEntity currentUser) {
        userRepository.save(currentUser);
    }

    public Optional<UserEntity> findByUserName(String username) {
        return Optional.of(userRepository.getUserByEmail(username));
    }

    public OrganizationEntity getCurrentOrgByUserName(String username) {
        String sql = "SELECT o.* FROM organization o " +
                "JOIN organization_user ou ON o.id = ou.organization_id " +
                "JOIN users u ON ou.user_id = u.id " +
                "WHERE u.email = :email";
        try {
            return (OrganizationEntity) entityManager.createNativeQuery(sql, OrganizationEntity.class)
                    .setParameter("email", username)
                    .getSingleResult();
        } catch (Exception e) {
            return null;
        }
    }

    public OrganizationUserEntity getCurrentOrgUserByUser(String username) {
        String sql = """
                select
                    ou.*
                from
                    organization_user ou
                join organization o on
                    o.id = ou.organization_id
                join users u on
                    ou.user_id = u.id
                where
                    u.email = :email
                """;
        try {
            return (OrganizationUserEntity) entityManager.createNativeQuery(sql, OrganizationUserEntity.class)
                    .setParameter("email", username)
                    .getSingleResult();
        } catch (Exception e) {
            return null;
        }
    }
}
