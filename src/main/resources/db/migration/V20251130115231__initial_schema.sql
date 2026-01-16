-- =========================================
-- COMBINED MIGRATION - Initial Schema
-- =========================================

-- -------------------------
-- SEQUENCE
-- -------------------------
CREATE SEQUENCE common_seq_gen
    START WITH 1000000
    INCREMENT BY 1
    MINVALUE 1000000
    NO MAXVALUE
    CACHE 1;

-- -------------------------
-- USERS TABLE
-- -------------------------
CREATE TABLE users (
    id BIGINT PRIMARY KEY DEFAULT nextval('common_seq_gen'),
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    verify_token VARCHAR(30) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------
-- REFRESH TOKENS TABLE
-- -------------------------
CREATE TABLE refresh_tokens (
    id BIGINT PRIMARY KEY DEFAULT nextval('common_seq_gen'),
    user_id BIGINT UNIQUE NOT NULL,
    token VARCHAR(500) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN DEFAULT FALSE,
    created_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refresh_token_user FOREIGN KEY (user_id) REFERENCES users(id)
);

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
    CONSTRAINT fk_org_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT chk_org_type CHECK (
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
    CONSTRAINT fk_org_user_org FOREIGN KEY (organization_id) REFERENCES organization(id),
    CONSTRAINT fk_org_user_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uc_org_user UNIQUE (organization_id, user_id),
    CONSTRAINT chk_org_user_role CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'MEMBER'))
);

