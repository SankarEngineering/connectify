package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.*;
import com.sankar.core.entity.User;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PresenceService {

    private final UserJpaRepository userRepository;
    private final WorkspaceMemberJpaRepository workspaceMemberRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public void setUserOnline(Long userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setOnline(true);
            userRepository.save(user);
            broadcastPresenceUpdate(user, true);
            log.debug("User {} is now online", userId);
        });
    }

    @Transactional
    public void setUserOffline(Long userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setOnline(false);
            userRepository.save(user);
            broadcastPresenceUpdate(user, false);
            log.debug("User {} is now offline", userId);
        });
    }

    @Transactional(readOnly = true)
    public List<UserPresence> getWorkspacePresence(Long workspaceId) {
        return workspaceMemberRepository.findByWorkspaceId(workspaceId).stream()
                .map(member -> new UserPresence(
                        member.getUser().getId(),
                        member.getUser().getIsOnline(),
                        member.getUser().getLastSeen()
                ))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserPresence getUserPresence(Long userId) {
        return userRepository.findById(userId)
                .map(user -> new UserPresence(
                        user.getId(),
                        user.getIsOnline(),
                        user.getLastSeen()
                ))
                .orElse(new UserPresence(userId, false, null));
    }

    private void broadcastPresenceUpdate(User user, boolean isOnline) {
        PresenceUpdate update = new PresenceUpdate(user.getId(), isOnline);

        // Broadcast to all workspaces the user is a member of
        workspaceMemberRepository.findByUserId(user.getId()).forEach(member -> {
            messagingTemplate.convertAndSend(
                    "/topic/workspace." + member.getWorkspace().getId() + ".presence",
                    update
            );
        });
    }

    @Transactional
    public void updateLastSeen(Long userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setLastSeen(OffsetDateTime.now());
            userRepository.save(user);
        });
    }
}

