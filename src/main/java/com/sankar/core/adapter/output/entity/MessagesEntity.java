package com.sankar.core.adapter.output.entity;

import com.sankar.core.entity.BaseEntity;
import com.sankar.core.entity.MessageStatus;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

@EqualsAndHashCode(callSuper = true)
@Data
@Entity
@Table(name = "messages")
public class MessagesEntity extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    UserEntity user;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "to_user_id", nullable = false, updatable = false)
    UserEntity to;

    @Column(nullable = false)
    String message;

    @Column(nullable = false,unique = true)
    String clientId;

    @Column(nullable = false,unique =true)
    @Enumerated(EnumType.ORDINAL)
    MessageStatus status;


}
