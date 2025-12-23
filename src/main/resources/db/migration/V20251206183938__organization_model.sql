-- -------------------------
-- ORGANIZATION TABLE
-- -------------------------
CREATE TABLE organization (
    id BIGINT PRIMARY KEY DEFAULT nextval('common_seq_gen'),

    name VARCHAR(255) NOT NULL UNIQUE,
    type VARCHAR(50) NOT NULL,

    created_by BIGINT NOT NULL,

    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_org_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
);

ALTER TABLE organization
ADD CONSTRAINT chk_org_type CHECK (
    type IN (
        'IT',
        'COMMERCE',
        'FOOD_BUSINESS',
        'EDUCATION',
        'HEALTHCARE',
        'MANUFACTURING',
        'FINANCE',
        'HOSPITALITY',
        'TRANSPORT',
        'REAL_ESTATE',
        'RETAIL',
        'CONSULTING',
        'GOVERNMENT',
        'NON_PROFIT',
        'ENERGY',
        'ENTERTAINMENT',
        'AGRICULTURE',
        'TELECOMMUNICATION',
        'PHARMACEUTICAL',
        'CONSTRUCTION'
    )
);


-- -------------------------
-- ORGANIZATION USER TABLE
-- -------------------------
CREATE TABLE organization_user (
    id BIGINT PRIMARY KEY DEFAULT nextval('common_seq_gen'),

    organization_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role VARCHAR(50) NOT NULL,

    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_org_user_org
        FOREIGN KEY (organization_id) REFERENCES organization(id),

    CONSTRAINT fk_org_user_user
        FOREIGN KEY (user_id) REFERENCES users(id)
);

ALTER TABLE organization_user
ADD CONSTRAINT uc_org_user UNIQUE (organization_id, user_id);

ALTER TABLE organization_user
ADD CONSTRAINT chk_org_user_role CHECK (
    role IN ('SUPER_ADMIN', 'ADMIN', 'MEMBER')
);
