-- Add idempotent key to messages for duplicate prevention

-- Add idempotent_key column to messages table
ALTER TABLE messages ADD COLUMN idempotent_key VARCHAR(36);

-- Create unique index on idempotent_key (only for non-null values)
CREATE UNIQUE INDEX idx_messages_idempotent_key ON messages(idempotent_key) WHERE idempotent_key IS NOT NULL;

-- Create index for faster lookups
CREATE INDEX idx_messages_sender_idempotent ON messages(sender_id, idempotent_key) WHERE idempotent_key IS NOT NULL;

