package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.ChannelResponse;
import com.sankar.core.dto.ChatDTOs.CreateChannelRequest;
import com.sankar.core.dto.ChatDTOs.CreateDMRequest;
import com.sankar.core.dto.ChatDTOs.MessageListResponse;
import com.sankar.core.dto.ChatDTOs.MessageResponse;
import com.sankar.core.dto.ChatDTOs.SendMessageRequest;
import com.sankar.core.dto.ChatDTOs.WebSocketMessage;
import com.sankar.core.entity.Channel;
import com.sankar.core.entity.ChannelMember;
import com.sankar.core.entity.Message;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.entity.WorkspaceMember;
import com.sankar.core.exception.CommonException;
import com.sankar.core.exception.ErrorCode;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.MessageStatus;
import com.sankar.core.model.enums.WorkspaceRole;
import com.sankar.core.repository.ChannelJpaRepository;
import com.sankar.core.repository.ChannelMemberJpaRepository;
import com.sankar.core.repository.EventQueueJpaRepository;
import com.sankar.core.repository.MessageJpaRepository;
import com.sankar.core.repository.MessageReadReceiptJpaRepository;
import com.sankar.core.repository.UserJpaRepository;
import com.sankar.core.repository.WorkspaceMemberJpaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock private ChannelJpaRepository channelRepository;
    @Mock private ChannelMemberJpaRepository channelMemberRepository;
    @Mock private MessageJpaRepository messageRepository;
    @Mock private EventQueueJpaRepository eventQueueRepository;
    @Mock private MessageReadReceiptJpaRepository messageReadReceiptRepository;
    @Mock private UserJpaRepository userRepository;
    @Mock private WorkspaceMemberJpaRepository workspaceMemberRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ChatService chatService;

    @Test
    void sendAndListMessagesForChannelMember() {
        User sender = User.builder().id(1L).displayName("Ada").username("ada").email("ada@example.com").build();
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(sender).build();
        Channel channel = Channel.builder()
                .id(100L)
                .workspace(workspace)
                .name("general")
                .type(ChannelType.CHANNEL)
                .isPrivate(false)
                .createdBy(sender)
                .build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(sender));
        when(channelRepository.findById(100L)).thenReturn(Optional.of(channel));
        when(channelMemberRepository.existsByChannelIdAndUserId(100L, 1L)).thenReturn(true);
        when(messageRepository.save(any(Message.class))).thenAnswer(invocation -> {
            Message message = invocation.getArgument(0);
            message.setId(500L);
            message.setSentAt(OffsetDateTime.parse("2026-09-09T10:00:00Z"));
            message.setStatus(MessageStatus.SENT);
            message.setAttachments(new ArrayList<>());
            return message;
        });
        when(eventQueueRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        MessageResponse sent = chatService.sendMessage(1L, new SendMessageRequest(
                100L, "hello team", null, null, List.of()));

        assertThat(sent.id()).isEqualTo(500L);
        assertThat(sent.content()).isEqualTo("hello team");
        assertThat(sent.senderId()).isEqualTo(1L);
        assertThat(sent.sentAt()).isNotNull();

        Message stored = Message.builder()
                .id(500L)
                .channel(channel)
                .sender(sender)
                .content("hello team")
                .sentAt(OffsetDateTime.parse("2026-09-09T10:00:00Z"))
                .status(MessageStatus.SENT)
                .attachments(new ArrayList<>())
                .build();
        when(messageRepository.findByChannelIdOrderBySentAtDesc(any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(stored)));

        MessageListResponse page = chatService.getMessages(1L, 100L, 0, 50);
        assertThat(page.messages()).hasSize(1);
        assertThat(page.messages().get(0).content()).isEqualTo("hello team");
        assertThat(page.hasMore()).isFalse();
        verify(messagingTemplate).convertAndSend(eq("/topic/channel.100"), any(WebSocketMessage.class));
    }

    @Test
    void sendMessagePublishesOnlyAfterTheTransactionCommits() {
        User sender = User.builder().id(1L).displayName("Ada").username("ada").email("ada@example.com").build();
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(sender).build();
        Channel channel = Channel.builder()
                .id(100L)
                .workspace(workspace)
                .name("general")
                .type(ChannelType.CHANNEL)
                .isPrivate(false)
                .createdBy(sender)
                .build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(sender));
        when(channelRepository.findById(100L)).thenReturn(Optional.of(channel));
        when(channelMemberRepository.existsByChannelIdAndUserId(100L, 1L)).thenReturn(true);
        when(messageRepository.save(any(Message.class))).thenAnswer(invocation -> {
            Message message = invocation.getArgument(0);
            message.setId(500L);
            message.setSentAt(OffsetDateTime.parse("2026-09-09T10:00:00Z"));
            message.setStatus(MessageStatus.SENT);
            message.setAttachments(new ArrayList<>());
            return message;
        });
        when(eventQueueRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
        TransactionSynchronizationManager.initSynchronization();
        try {
            chatService.sendMessage(1L, new SendMessageRequest(100L, "hello team", null, null, List.of()));
            verify(messagingTemplate, never()).convertAndSend(eq("/topic/channel.100"), any(WebSocketMessage.class));

            for (TransactionSynchronization synchronization : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCommit();
            }

            verify(messagingTemplate).convertAndSend(
                    eq("/topic/channel.100"),
                    argThat((WebSocketMessage frame) ->
                            "NEW_MESSAGE".equals(frame.type())
                                    && frame.payload() instanceof MessageResponse message
                                    && Long.valueOf(500L).equals(message.id()))
            );
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void createDmIsPrivateAndAddsBothMembers() {
        User ada = user(1L, "Ada");
        User bob = user(2L, "Bob");
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(ada).build();
        stubWorkspaceMembers(workspace, ada, bob);
        when(channelRepository.findDMChannelBetweenUsers(10L, 1L, 2L)).thenReturn(Optional.empty());
        when(userRepository.findById(1L)).thenReturn(Optional.of(ada));
        when(userRepository.findById(2L)).thenReturn(Optional.of(bob));
        when(channelRepository.save(any(Channel.class))).thenAnswer(invocation -> {
            Channel channel = invocation.getArgument(0);
            channel.setId(200L);
            return channel;
        });
        when(channelMemberRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        stubEmptyTranscript(200L, List.of(
                member(200L, ada),
                member(200L, bob)
        ));

        ChannelResponse dm = chatService.getOrCreateDM(1L, new CreateDMRequest(10L, 2L));

        assertThat(dm.type()).isEqualTo(ChannelType.DM);
        assertThat(dm.isPrivate()).isTrue();
        assertThat(dm.name()).isEqualTo("Bob");
        verify(channelMemberRepository, times(2)).save(any());
    }

    @Test
    void createGroupIsGroupTypeNotNamedChannel() {
        User ada = user(1L, "Ada");
        User bob = user(2L, "Bob");
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(ada).build();
        WorkspaceMember adaMembership = WorkspaceMember.builder().workspace(workspace).user(ada).build();
        WorkspaceMember bobMembership = WorkspaceMember.builder().workspace(workspace).user(bob).build();
        when(workspaceMemberRepository.findByWorkspaceIdAndUserId(10L, 1L)).thenReturn(Optional.of(adaMembership));
        when(workspaceMemberRepository.findByWorkspaceIdAndUserIds(eq(10L), anyList()))
                .thenReturn(List.of(bobMembership));
        when(channelRepository.existsByWorkspaceIdAndName(10L, "leads")).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(ada));
        when(channelRepository.save(any(Channel.class))).thenAnswer(invocation -> {
            Channel channel = invocation.getArgument(0);
            assertThat(channel.getType()).isEqualTo(ChannelType.GROUP);
            assertThat(channel.isPrivate()).isTrue();
            channel.setId(300L);
            return channel;
        });
        when(channelMemberRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        stubEmptyTranscript(300L, List.of(member(300L, ada), member(300L, bob)));

        ChannelResponse group = chatService.getOrCreateGroup(1L, new CreateChannelRequest(
                10L, "leads", ChannelType.CHANNEL, List.of(2L, 1L)));

        assertThat(group.type()).isEqualTo(ChannelType.GROUP);
        assertThat(group.name()).isEqualTo("leads");
        verify(channelMemberRepository, times(2)).save(any());
    }

    @Test
    void createGroupRequiresAnotherMember() {
        User ada = user(1L, "Ada");
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(ada).build();
        when(workspaceMemberRepository.findByWorkspaceIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(WorkspaceMember.builder().workspace(workspace).user(ada).build()));

        assertThatThrownBy(() -> chatService.getOrCreateGroup(1L, new CreateChannelRequest(
                10L, "solo", ChannelType.GROUP, List.of(1L))))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.VALIDATION_ERROR.getCode());
    }

    @Test
    void nonMemberCannotSendInPrivateGroup() {
        User ada = user(1L, "Ada");
        User cary = user(3L, "Cary");
        Workspace workspace = Workspace.builder().id(10L).name("Acme").createdBy(ada).build();
        Channel group = Channel.builder()
                .id(300L)
                .workspace(workspace)
                .name("leads")
                .type(ChannelType.GROUP)
                .isPrivate(true)
                .createdBy(ada)
                .build();
        when(userRepository.findById(3L)).thenReturn(Optional.of(cary));
        when(channelRepository.findById(300L)).thenReturn(Optional.of(group));
        when(channelMemberRepository.existsByChannelIdAndUserId(300L, 3L)).thenReturn(false);

        assertThatThrownBy(() -> chatService.sendMessage(3L, new SendMessageRequest(
                300L, "sneaky", null, null, List.of())))
                .isInstanceOf(CommonException.class)
                .extracting(ex -> ((CommonException) ex).getCode())
                .isEqualTo(ErrorCode.NOT_CHANNEL_MEMBER.getCode());
    }

    private static User user(long id, String name) {
        return User.builder().id(id).displayName(name).username(name.toLowerCase())
                .email(name.toLowerCase() + "@example.com").build();
    }

    private static ChannelMember member(long channelId, User user) {
        Channel channel = Channel.builder().id(channelId).build();
        return ChannelMember.builder()
                .channel(channel)
                .user(user)
                .role(WorkspaceRole.MEMBER)
                .unreadCount(0)
                .build();
    }

    private void stubWorkspaceMembers(Workspace workspace, User... users) {
        for (User user : users) {
            when(workspaceMemberRepository.findByWorkspaceIdAndUserId(workspace.getId(), user.getId()))
                    .thenReturn(Optional.of(WorkspaceMember.builder().workspace(workspace).user(user).build()));
        }
    }

    private void stubEmptyTranscript(long channelId, List<ChannelMember> members) {
        when(channelMemberRepository.findByChannelId(channelId)).thenReturn(members);
        when(messageRepository.findByChannelIdOrderBySentAtDesc(any(), any(Pageable.class)))
                .thenReturn(Page.empty());
    }
}
