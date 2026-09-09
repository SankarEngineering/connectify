package com.sankar.core.service;

import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkspaceServiceTest {

    @Mock private WorkspaceJpaRepository workspaceRepository;
    @Mock private WorkspaceMemberJpaRepository memberRepository;
    @Mock private UserJpaRepository userRepository;
    @Mock private ChannelService channelService;

    @InjectMocks
    private WorkspaceService workspaceService;

    @Test
    void createWorkspaceAddsOwnerAndDefaultGeneralChannel() {
        User creator = User.builder().id(1L).displayName("Ada").email("ada@example.com").build();
        when(workspaceRepository.save(any(Workspace.class))).thenAnswer(invocation -> {
            Workspace workspace = invocation.getArgument(0);
            workspace.setId(10L);
            return workspace;
        });
        when(memberRepository.save(any(WorkspaceMember.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Workspace created = workspaceService.createWorkspace("Acme", creator);

        assertThat(created.getId()).isEqualTo(10L);
        assertThat(created.getName()).isEqualTo("Acme");
        verify(channelService).createDefaultGeneralChannel(created, creator);
    }
}
