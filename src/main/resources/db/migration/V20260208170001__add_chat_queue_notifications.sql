-- Message Queue for processing messages asynchronously
CREATE TYPE message_queue_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE message_queue (
    id              BIGSERIAL               PRIMARY KEY,
    message_id      BIGINT                  NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    status          message_queue_status    NOT NULL DEFAULT 'PENDING',
    retry_count     INT                     NOT NULL DEFAULT 0,
    error_message   TEXT,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMPTZ,
    CONSTRAINT uk_message_queue_message UNIQUE (message_id)
);

ALTER SEQUENCE message_queue_id_seq RESTART WITH 1000000000;

CREATE INDEX idx_message_queue_status ON message_queue(status);
CREATE INDEX idx_message_queue_created_at ON message_queue(created_at);

-- Notifications table
CREATE TYPE notification_type AS ENUM ('MESSAGE', 'MENTION', 'INVITE', 'SYSTEM');

CREATE TABLE notifications (
    id              BIGSERIAL           PRIMARY KEY,
    user_id         BIGINT              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type            notification_type   NOT NULL,
    title           VARCHAR(255)        NOT NULL,
    content         TEXT,
    reference_id    BIGINT,
    reference_type  VARCHAR(50),
    is_read         BOOLEAN             NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE notifications_id_seq RESTART WITH 1000000000;

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- Add last_message_at to channels for sorting recent chats
ALTER TABLE channels ADD COLUMN last_message_at TIMESTAMPTZ;

-- Update existing channels with their last message time
UPDATE channels c SET last_message_at = (
    SELECT MAX(sent_at) FROM messages m WHERE m.channel_id = c.id
);

-- Create index for efficient sorting
CREATE INDEX idx_channels_last_message_at ON channels(last_message_at DESC NULLS LAST);

-- Add is_online and last_seen to users for presence tracking
ALTER TABLE users ADD COLUMN is_online BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN last_seen TIMESTAMPTZ;

