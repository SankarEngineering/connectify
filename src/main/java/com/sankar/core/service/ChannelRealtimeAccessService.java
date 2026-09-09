package com.sankar.core.service;

import com.sankar.core.entity.Channel;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.repository.ChannelJpaRepository;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChannelRealtimeAccessService {

    private final ChannelJpaRepository channelRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final WorkspaceMemberJpaRepository workspaceMemberRepository;

    /**
     * Private/DM/group: channel member only. Public named channels: any workspace member.
     */
    @Transactional(readOnly = true)
    public boolean canAccessRealtime(Long userId, Long channelId) {
        Channel target = channelRepository.findById(channelId).orElse(null);
        if (target == null) {
            return false;
        }
        if (channelMemberRepository.existsByChannelIdAndUserId(channelId, userId)) {
            return true;
        }
        if (!target.isPrivate()
                && target.getType() != ChannelType.DM
                && target.getType() != ChannelType.GROUP) {
            return workspaceMemberRepository.existsByWorkspaceIdAndUserId(
                    target.getWorkspace().getId(), userId);
        }
        return false;
    }
}
