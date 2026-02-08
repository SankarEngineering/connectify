-- Make email nullable to support OAuth providers that don't provide email (e.g., GitHub with private email)
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Add an index on oauth_id for faster lookups since we now primarily use oauth_id for user identification
CREATE INDEX IF NOT EXISTS idx_users_oauth_id ON users(oauth_id);

