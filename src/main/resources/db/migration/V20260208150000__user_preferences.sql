-- USER_PREFERENCES
CREATE TABLE user_preferences (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    dark_mode       BOOLEAN         NOT NULL DEFAULT false,
    language        VARCHAR(10)     NOT NULL DEFAULT 'en',
    timezone        VARCHAR(50)     NOT NULL DEFAULT 'UTC',
    notifications_enabled BOOLEAN   NOT NULL DEFAULT true,
    email_notifications   BOOLEAN   NOT NULL DEFAULT true,
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE user_preferences_id_seq RESTART WITH 1000000000;

CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);

