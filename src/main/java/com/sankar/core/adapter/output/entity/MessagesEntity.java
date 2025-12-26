package com.sankar.core.adapter.output.entity;

import com.sankar.core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

@EqualsAndHashCode(callSuper = true)
@Data
@Entity
@Table(name = "messages")
public class MessagesEntity extends BaseEntity {

    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    UserEntity user;

    @OneToOne
    @JoinColumn(name = "to_user_id", nullable = false, updatable = false)
    UserEntity to;

    @Column(nullable = false)
    String message;

}
