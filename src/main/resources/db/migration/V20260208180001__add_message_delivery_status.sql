-- Add message delivery status tracking

-- Create enum for message status
CREATE TYPE message_status AS ENUM ('SENT', 'DELIVERED', 'READ');

-- Add status column to messages table
ALTER TABLE messages ADD COLUMN status message_status NOT NULL DEFAULT 'SENT';

-- Create table to track individual read receipts per user
CREATE TABLE message_read_receipts (
    id              BIGSERIAL       PRIMARY KEY,
    message_id      BIGINT          NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id         BIGINT          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at         TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    
    CONSTRAINT uk_message_read_receipts UNIQUE (message_id, user_id)
);

CREATE INDEX idx_message_read_receipts_message ON message_read_receipts(message_id);
CREATE INDEX idx_message_read_receipts_user ON message_read_receipts(user_id);

-- Add sound notification preference to user_preferences
ALTER TABLE user_preferences ADD COLUMN sound_notifications BOOLEAN NOT NULL DEFAULT true;

