package com.sankar.core.adapter.output.entity;

import com.sankar.core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.List;


@EqualsAndHashCode(callSuper = true)
@Data
@Entity
@Table(name = "organization")
public class OrganizationEntity extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrgType type;

    @ManyToOne
    @JoinColumn(name = "created_by", nullable = false, updatable = false)
    private UserEntity createdBy;

    @OneToMany(mappedBy = "organization")
    private List<OrganizationUserEntity> users;  // List of users belonging to this org

    public enum OrgType {
        IT,
        COMMERCE,
        FOOD_BUSINESS,
        EDUCATION,
        HEALTHCARE,
        MANUFACTURING,
        FINANCE,
        HOSPITALITY,
        TRANSPORT,
        REAL_ESTATE,
        RETAIL,
        CONSULTING,
        GOVERNMENT,
        NON_PROFIT,
        ENERGY,
        ENTERTAINMENT,
        AGRICULTURE,
        TELECOMMUNICATION,
        PHARMACEUTICAL,
        CONSTRUCTION
    }

}

