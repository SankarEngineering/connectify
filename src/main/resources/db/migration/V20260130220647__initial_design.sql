-- USERS
CREATE TABLE users (
                       id              BIGSERIAL           PRIMARY KEY,
                       display_name    VARCHAR(100)        NOT NULL,
                       email           VARCHAR(255)        NOT NULL UNIQUE,
                       oauth_id        VARCHAR(255)        UNIQUE,
                       created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE users_id_seq RESTART WITH 1000000000;


-- WORKSPACES
CREATE TABLE workspaces (
                            id          BIGSERIAL       PRIMARY KEY,
                            name        VARCHAR(100)    NOT NULL,
                            created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
                            created_by  BIGINT          NOT NULL
                                REFERENCES users(id)
                                    ON DELETE RESTRICT
);

ALTER SEQUENCE workspaces_id_seq RESTART WITH 1000000000;

CREATE TYPE workspace_role AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER');

-- WORKSPACE_MEMBERS
CREATE TABLE workspace_members (
                                   id              BIGSERIAL           PRIMARY KEY,
                                   workspace_id    BIGINT              NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
                                   user_id         BIGINT              NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
                                   role            workspace_role      NOT NULL DEFAULT 'MEMBER',
                                   joined_at       TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

                                   CONSTRAINT uk_workspace_members UNIQUE (workspace_id, user_id)
);

ALTER SEQUENCE workspace_members_id_seq RESTART WITH 1000000000;

CREATE TYPE channel_type AS ENUM ('DM', 'GROUP', 'CHANNEL', 'ANNOUNCEMENT');

-- CHANNELS
CREATE TABLE channels (
                          id              BIGSERIAL       PRIMARY KEY,
                          workspace_id    BIGINT          NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
                          name            VARCHAR(100)    NOT NULL,
                          type            channel_type    NOT NULL,
                          created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
                          created_by      BIGINT          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

                          CONSTRAINT uk_channel_name_per_workspace UNIQUE (workspace_id, name)
);

ALTER SEQUENCE channels_id_seq RESTART WITH 1000000000;

CREATE TABLE channel_members (
                                id              BIGSERIAL           PRIMARY KEY,
                                channel_id      BIGINT              NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
                                user_id         BIGINT              NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
                                joined_at       TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
                                last_read_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
                                role            workspace_role      NOT NULL DEFAULT 'MEMBER',
                                unread_count    INT                 NOT NULL DEFAULT 0,
                                CONSTRAINT uk_channel_members UNIQUE (channel_id, user_id)
);

ALTER SEQUENCE channel_members_id_seq RESTART WITH 1000000000;

-- MESSAGES
CREATE TABLE messages (
                          id          BIGSERIAL       PRIMARY KEY,
                          channel_id  BIGINT          NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
                          sender_id   BIGINT          NOT NULL REFERENCES users(id)   ON DELETE RESTRICT,
                          content     TEXT            NOT NULL,
                          sent_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
                          reply_to_id BIGINT          REFERENCES messages(id)          ON DELETE SET NULL
);

ALTER SEQUENCE messages_id_seq RESTART WITH 1000000000;


-- ATTACHMENTS
CREATE TABLE attachments (
                             id              BIGSERIAL       PRIMARY KEY,
                             message_id      BIGINT          NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
                             url             TEXT            NOT NULL,
                             mime_type       VARCHAR(100)    NOT NULL,
                             size_bytes      BIGINT          NOT NULL CHECK (size_bytes >= 0),
                             uploaded_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE attachments_id_seq RESTART WITH 1000000000;


CREATE TYPE invite_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED');

-- INVITES
CREATE TABLE invites (
                         id              BIGSERIAL           PRIMARY KEY,
                         workspace_id    BIGINT              NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
                         email           VARCHAR(255)        NOT NULL,
                         invited_by      BIGINT              NOT NULL REFERENCES users(id)     ON DELETE RESTRICT,
                         status          invite_status       NOT NULL DEFAULT 'PENDING',
                         expires_at      TIMESTAMPTZ,
                         created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

                         CONSTRAINT uk_invite_email_per_workspace UNIQUE (workspace_id, email)
);

ALTER SEQUENCE invites_id_seq RESTART WITH 1000000000;