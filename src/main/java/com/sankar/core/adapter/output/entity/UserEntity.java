package com.sankar.core.adapter.output.entity;

import com.sankar.core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Setter
@Getter
@Table(name = "Users")
public class UserEntity extends BaseEntity {

    @Column(nullable = false)
    String firstName;

    @Column(nullable = false)
    String lastName;

    @Column(unique = true,nullable = false)
    String email;

    @Column( nullable = false)
    boolean isActive;

    @Column(nullable = false)
    String password_hash;

}
