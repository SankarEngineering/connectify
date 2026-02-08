-- Add username column to users table
-- Username is the primary identifier from OAuth (e.g., GitHub login)
-- It can be null initially if OAuth provider doesn't provide it, user will be prompted to set it

ALTER TABLE users ADD COLUMN username VARCHAR(50);

-- Add unique constraint on username (allows null values)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username IS NOT NULL;

-- Add index for faster username lookups
CREATE INDEX IF NOT EXISTS idx_users_username_lookup ON users(username);

