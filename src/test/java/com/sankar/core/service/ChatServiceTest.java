package com.sankar.core.service;

import com.sankar.core.dto.ChatDTOs.MessageListResponse;
import com.sankar.core.dto.ChatDTOs.MessageResponse;
import com.sankar.core.dto.ChatDTOs.SendMessageRequest;
import com.sankar.core.entity.Channel;
import com.sankar.core.entity.Message;
import com.sankar.core.entity.User;
import com.sankar.core.entity.Workspace;
import com.sankar.core.model.enums.ChannelType;
import com.sankar.core.model.enums.MessageStatus;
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

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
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
    }
}
