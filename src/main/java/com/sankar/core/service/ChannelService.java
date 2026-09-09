package com.sankar.core.service;

import com.sankar.core.dto.ChannelDTOs.CreateChannelRequest;
import com.sankar.core.dto.ChatDTOs.ChannelMemberInfo;
import com.sankar.core.dto.ChatDTOs.ChannelResponse;
import com.sankar.core.entity.Channel;
import com.sankar.core.entity.ChannelMember;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.ChannelJpaRepository;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ChannelService {

    public static final String DEFAULT_CHANNEL_NAME = "general";

    private final ChannelJpaRepository channelRepository;
    private final ChannelMemberJpaRepository channelMemberRepository;
    private final WorkspaceJpaRepository workspaceRepository;
    private final WorkspaceMemberJpaRepository workspaceMemberRepository;
    private final UserJpaRepository userRepository;
    private final MessageJpaRepository messageRepository;

    @Transactional
    public Channel createDefaultGeneralChannel(Workspace workspace, User creator) {
        Channel channel = Channel.builder()
                .workspace(workspace)
                .name(DEFAULT_CHANNEL_NAME)
                .type(ChannelType.CHANNEL)
                .isPrivate(false)
                .createdBy(creator)
                .build();
        channel = channelRepository.save(channel);
        addMember(channel, creator, WorkspaceRole.OWNER);
        return channel;
    }

    @Transactional
    public ChannelResponse createChannel(Long workspaceId, CreateChannelRequest request, User currentUser) {
        requireWorkspaceMember(workspaceId, currentUser.getId());

        String name = request.name().trim();
        if (channelRepository.existsByWorkspaceIdAndName(workspaceId, name)) {
            throw new CommonException(ErrorCode.CHANNEL_ALREADY_EXISTS);
        }

        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new CommonException(ErrorCode.WORKSPACE_NOT_FOUND));

        Channel channel = Channel.builder()
                .workspace(workspace)
                .name(name)
                .type(ChannelType.CHANNEL)
                .isPrivate(request.isPrivate())
                .createdBy(currentUser)
                .build();
        channel = channelRepository.save(channel);
        addMember(channel, currentUser, WorkspaceRole.OWNER);

        if (request.isPrivate()) {
            addRequestedMembers(channel, workspaceId, request.memberIds(), currentUser.getId());
        }

        return toChannelResponse(channel, currentUser.getId());
    }

    @Transactional(readOnly = true)
    public List<ChannelResponse> listChannels(Long workspaceId, User currentUser) {
        requireWorkspaceMember(workspaceId, currentUser.getId());
        return channelRepository.findVisibleNamedChannels(workspaceId, currentUser.getId()).stream()
                .map(channel -> toChannelResponse(channel, currentUser.getId()))
                .toList();
    }

    @Transactional
    public ChannelResponse getChannel(Long channelId, User currentUser) {
        Channel channel = loadChannel(channelId);
        ensureCanView(channel, currentUser.getId());
        if (!channel.isPrivate() && !isChannelMember(channelId, currentUser.getId())) {
            requireWorkspaceMember(channel.getWorkspace().getId(), currentUser.getId());
            addMember(channel, currentUser, WorkspaceRole.MEMBER);
        }
        return toChannelResponse(channel, currentUser.getId());
    }

    @Transactional(readOnly = true)
    public List<ChannelMember> listMembers(Long channelId, User currentUser) {
        Channel channel = loadChannel(channelId);
        ensureCanView(channel, currentUser.getId());
        return channelMemberRepository.findByChannelId(channelId);
    }

    @Transactional
    public ChannelMember addMember(Long channelId, Long userId, User currentUser) {
        Channel channel = loadChannel(channelId);
        requireWorkspaceMember(channel.getWorkspace().getId(), currentUser.getId());
        requireWorkspaceMember(channel.getWorkspace().getId(), userId);

        if (channel.isPrivate()) {
            requireChannelAdmin(channel, currentUser.getId());
        } else if (!currentUser.getId().equals(userId)) {
            requireChannelAdmin(channel, currentUser.getId());
        }

        if (channelMemberRepository.existsByChannelIdAndUserId(channelId, userId)) {
            throw new CommonException(ErrorCode.USER_ALREADY_MEMBER);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));
        return addMember(channel, user, WorkspaceRole.MEMBER);
    }

    @Transactional
    public ChannelMember joinChannel(Long channelId, User currentUser) {
        Channel channel = loadChannel(channelId);
        requireWorkspaceMember(channel.getWorkspace().getId(), currentUser.getId());
        if (channel.isPrivate()) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }
        if (channel.getType() == ChannelType.DM) {
            throw new CommonException(ErrorCode.ACCESS_DENIED);
        }
        return channelMemberRepository.findByChannelIdAndUserId(channelId, currentUser.getId())
                .orElseGet(() -> addMember(channel, currentUser, WorkspaceRole.MEMBER));
    }

    @Transactional
    public void removeMember(Long channelId, Long userId, User currentUser) {
        Channel channel = loadChannel(channelId);
        ChannelMember target = channelMemberRepository.findByChannelIdAndUserId(channelId, userId)
                .orElseThrow(() -> new CommonException(ErrorCode.NOT_CHANNEL_MEMBER));

        boolean leavingSelf = currentUser.getId().equals(userId);
        if (!leavingSelf) {
            requireChannelAdmin(channel, currentUser.getId());
        } else {
            ensureCanView(channel, currentUser.getId());
        }

        if (channelMemberRepository.findByChannelId(channelId).size() <= 1) {
            throw new CommonException(ErrorCode.CANNOT_LEAVE_CHANNEL);
        }

        channelMemberRepository.delete(target);
    }

    public boolean isChannelMember(Long channelId, Long userId) {
        return channelMemberRepository.existsByChannelIdAndUserId(channelId, userId);
    }

    public void requireChannelMember(Long channelId, Long userId) {
        if (!isChannelMember(channelId, userId)) {
            throw new CommonException(ErrorCode.NOT_CHANNEL_MEMBER);
        }
    }

    private void addRequestedMembers(Channel channel, Long workspaceId, List<Long> memberIds, Long creatorId) {
        Set<Long> unique = new LinkedHashSet<>(memberIds);
        unique.remove(creatorId);
        for (Long memberId : unique) {
            requireWorkspaceMember(workspaceId, memberId);
            User user = userRepository.findById(memberId)
                    .orElseThrow(() -> new CommonException(ErrorCode.USER_NOT_FOUND));
            if (!channelMemberRepository.existsByChannelIdAndUserId(channel.getId(), memberId)) {
                addMember(channel, user, WorkspaceRole.MEMBER);
            }
        }
    }

    private ChannelMember addMember(Channel channel, User user, WorkspaceRole role) {
        ChannelMember member = ChannelMember.builder()
                .channel(channel)
                .user(user)
                .role(role)
                .build();
        return channelMemberRepository.save(member);
    }

    private Channel loadChannel(Long channelId) {
        return channelRepository.findById(channelId)
                .orElseThrow(() -> new CommonException(ErrorCode.CHANNEL_NOT_FOUND));
    }

    private void requireWorkspaceMember(Long workspaceId, Long userId) {
        if (!workspaceMemberRepository.existsByWorkspaceIdAndUserId(workspaceId, userId)) {
            throw new CommonException(ErrorCode.USER_NOT_MEMBER);
        }
    }

    private void requireChannelAdmin(Channel channel, Long userId) {
        ChannelMember member = channelMemberRepository.findByChannelIdAndUserId(channel.getId(), userId)
                .orElseThrow(() -> new CommonException(ErrorCode.NOT_CHANNEL_MEMBER));
        if (member.getRole() != WorkspaceRole.OWNER && member.getRole() != WorkspaceRole.ADMIN) {
            throw new CommonException(ErrorCode.INSUFFICIENT_PERMISSIONS);
        }
    }

    private void ensureCanView(Channel channel, Long userId) {
        requireWorkspaceMember(channel.getWorkspace().getId(), userId);
        if (channel.isPrivate() || channel.getType() == ChannelType.DM) {
            requireChannelMember(channel.getId(), userId);
        }
    }

    ChannelResponse toChannelResponse(Channel channel, Long currentUserId) {
        List<ChannelMember> members = channelMemberRepository.findByChannelId(channel.getId());

        List<ChannelMemberInfo> memberInfos = members.stream()
                .map(m -> new ChannelMemberInfo(
                        m.getUser().getId(),
                        m.getUser().getDisplayName(),
                        m.getUser().getUsername(),
                        m.getUser().getIsOnline(),
                        m.getUser().getLastSeen()
                ))
                .toList();

        String lastMessageContent = null;
        String lastMessageSenderName = null;
        var lastMessages = messageRepository.findByChannelIdOrderBySentAtDesc(
                channel.getId(), PageRequest.of(0, 1));
        if (!lastMessages.isEmpty()) {
            var lastMessage = lastMessages.getContent().get(0);
            lastMessageContent = lastMessage.getContent();
            if (lastMessageContent != null && lastMessageContent.length() > 50) {
                lastMessageContent = lastMessageContent.substring(0, 50) + "...";
            }
            lastMessageSenderName = lastMessage.getSender().getDisplayName();
        }

        int unreadCount = members.stream()
                .filter(m -> m.getUser().getId().equals(currentUserId))
                .map(ChannelMember::getUnreadCount)
                .findFirst()
                .orElse(0);

        String displayName = channel.getName();
        if (channel.getType() == ChannelType.DM) {
            displayName = memberInfos.stream()
                    .filter(m -> !m.userId().equals(currentUserId))
                    .map(ChannelMemberInfo::displayName)
                    .findFirst()
                    .orElse(channel.getName());
        }

        return new ChannelResponse(
                channel.getId(),
                channel.getWorkspace().getId(),
                displayName,
                channel.getType(),
                channel.isPrivate(),
                channel.getCreatedAt(),
                channel.getLastMessageAt(),
                lastMessageContent,
                lastMessageSenderName,
                unreadCount,
                memberInfos
        );
    }
}
