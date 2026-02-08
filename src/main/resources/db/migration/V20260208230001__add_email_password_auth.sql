-- Add email/password authentication support
-- This migration adds fields for password-based auth while preserving OAuth support

-- Add new columns to users table for password auth
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'OAUTH';

-- Update existing OAuth users to have email_verified = true (they verified via OAuth provider)
UPDATE users SET email_verified = TRUE WHERE oauth_id IS NOT NULL;

-- Make email nullable for OAuth users who might not have email
-- (already done in previous migration, but ensure it's nullable)
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Create table for email verification and password reset tokens
CREATE TABLE auth_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(6) NOT NULL,  -- 6-digit code for email verification
    token_type VARCHAR(20) NOT NULL,  -- 'EMAIL_VERIFICATION' or 'PASSWORD_RESET'
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT uk_auth_tokens_user_type UNIQUE (user_id, token_type)
);

-- Index for token lookup
CREATE INDEX idx_auth_tokens_token ON auth_tokens(token);
CREATE INDEX idx_auth_tokens_user_id ON auth_tokens(user_id);

-- Add comments
COMMENT ON COLUMN users.password_hash IS 'BCrypt hashed password for email/password auth';
COMMENT ON COLUMN users.email_verified IS 'Whether email has been verified (true for OAuth users)';
COMMENT ON COLUMN users.auth_provider IS 'Authentication provider: OAUTH or EMAIL';
COMMENT ON TABLE auth_tokens IS 'Stores verification codes for email verification and password reset';

