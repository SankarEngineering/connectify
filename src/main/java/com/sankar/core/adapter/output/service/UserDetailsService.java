package com.sankar.core.adapter.output.service;


import com.sankar.core.adapter.output.entity.UserEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsService implements org.springframework.security.core.userdetails.UserDetailsService {

    @Autowired
    UserManagementRepositoryService userManagementRepositoryService;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        UserEntity userByEmail = userManagementRepositoryService.getUserByEmail(username);

        if (userByEmail == null) {
            throw new UsernameNotFoundException(username);
        }
        return User.builder()
                .username(username)
                .accountExpired(false)
                .accountLocked(userByEmail.isActive())
                .password(userByEmail.getPassword_hash())
                .authorities("ROLE_USER")
                .build();
    }


}

