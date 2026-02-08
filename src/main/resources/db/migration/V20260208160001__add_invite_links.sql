-- Create invite_links table for token-based workspace invites
CREATE TABLE invite_links (
    id              BIGSERIAL           PRIMARY KEY,
    workspace_id    BIGINT              NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    token           VARCHAR(64)         NOT NULL UNIQUE,
    role            workspace_role      NOT NULL DEFAULT 'MEMBER',
    created_by      BIGINT              NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    max_uses        INTEGER             NULL,  -- NULL means unlimited
    use_count       INTEGER             NOT NULL DEFAULT 0,
    expires_at      TIMESTAMPTZ         NULL,  -- NULL means never expires
    is_active       BOOLEAN             NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE invite_links_id_seq RESTART WITH 1000000000;

-- Index for fast token lookup
CREATE INDEX idx_invite_links_token ON invite_links(token);

-- Index for workspace lookup
CREATE INDEX idx_invite_links_workspace ON invite_links(workspace_id);

