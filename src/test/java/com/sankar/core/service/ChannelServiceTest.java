package com.sankar.core.service;

import com.sankar.core.dto.ChannelDTOs.CreateChannelRequest;
import com.sankar.core.dto.ChatDTOs.ChannelResponse;
import com.sankar.core.entity.Channel;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.repository.ChannelJpaRepository;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChannelServiceTest {

    @Mock private ChannelJpaRepository channelRepository;
    @Mock private ChannelMemberJpaRepository channelMemberRepository;
    @Mock private WorkspaceJpaRepository workspaceRepository;
    @Mock private WorkspaceMemberJpaRepository workspaceMemberRepository;
    @Mock private UserJpaRepository userRepository;
    @Mock private MessageJpaRepository messageRepository;

    @InjectMocks
    private ChannelService channelService;

    private User owner;
    private Workspace workspace;

    @BeforeEach
    void setUp() {
        owner = User.builder().id(1L).displayName("Ada").email("ada@example.com").emailVerified(true).build();
        workspace = Workspace.builder().id(10L).name("Acme").createdBy(owner).build();
    }

    @Test
    void createPublicChannelAddsCreatorAsOwner() {
        when(workspaceMemberRepository.existsByWorkspaceIdAndUserId(10L, 1L)).thenReturn(true);
        when(channelRepository.existsByWorkspaceIdAndName(10L, "eng")).thenReturn(false);
        when(workspaceRepository.findById(10L)).thenReturn(Optional.of(workspace));
        when(channelRepository.save(any(Channel.class))).thenAnswer(invocation -> {
            Channel channel = invocation.getArgument(0);
            channel.setId(100L);
            return channel;
        });
        when(channelMemberRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(channelMemberRepository.findByChannelId(100L)).thenReturn(List.of());
        when(messageRepository.findByChannelIdOrderBySentAtDesc(any(), any(Pageable.class)))
                .thenReturn(Page.empty());

        ChannelResponse response = channelService.createChannel(
                10L, new CreateChannelRequest("eng", false, List.of()), owner);

        assertThat(response.id()).isEqualTo(100L);
        assertThat(response.isPrivate()).isFalse();
        assertThat(response.workspaceId()).isEqualTo(10L);
    }

    @Test
    void createChannelRequiresWorkspaceMembership() {
        when(workspaceMemberRepository.existsByWorkspaceIdAndUserId(10L, 1L)).thenReturn(false);

        assertThatThrownBy(() -> channelService.createChannel(
                10L, new CreateChannelRequest("eng", false, List.of()), owner))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.USER_NOT_MEMBER.getCode());
    }
}
