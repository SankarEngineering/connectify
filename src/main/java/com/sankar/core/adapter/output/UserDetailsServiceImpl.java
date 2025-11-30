package com.sankar.core.adapter.output;


import com.sankar.core.adapter.output.entity.UserEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    @Autowired
    UserManagementRepository userManagementRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        UserEntity userByEmail = userManagementRepository.getUserByEmail(username);

        if(userByEmail==null){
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

