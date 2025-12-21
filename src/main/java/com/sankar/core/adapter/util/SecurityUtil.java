package com.sankar.core.adapter.util;


import com.sankar.core.adapter.output.entity.OrganizationEntity;
import com.sankar.core.adapter.output.entity.OrganizationUserEntity;
import com.sankar.core.adapter.output.entity.UserEntity;
import com.sankar.core.adapter.output.service.UserManagementRepositoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@Component
public class SecurityUtil {

    private static UserManagementRepositoryService userManagementRepositoryService;

    @Autowired
    public SecurityUtil(UserManagementRepositoryService userRepository) {
        SecurityUtil.userManagementRepositoryService = userRepository; // inject once
    }

    public static UserEntity getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }

        String username = auth.getName();

        return userManagementRepositoryService.findByUserName(username)
                .orElse(null);
    }

    public static OrganizationEntity getCurrentOrganization(){
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }

        String username = auth.getName();
        return userManagementRepositoryService.getCurrentOrgByUserName(username);
    }

    public static OrganizationUserEntity getCurrentOrganizationUser(){
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }

        String username = auth.getName();
        return userManagementRepositoryService.getCurrentOrgUserByUser(username);
    }
}
