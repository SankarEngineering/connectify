package com.sankar.core.adapter.output.entity;

import com.sankar.core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Table(name = "refresh_tokens")
public class TokenEntity extends BaseEntity {

    @Column(nullable = false)
    String token;

    @OneToOne(cascade = CascadeType.REMOVE)
    @JoinColumn(nullable = false, name = "user_id", unique = true)
    UserEntity user;

    @Column(nullable = false)
    LocalDateTime expiresAt;

    @Column(nullable = false)
    boolean revoked;

}
