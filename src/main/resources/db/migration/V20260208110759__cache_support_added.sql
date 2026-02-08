CREATE UNLOGGED TABLE user_cache (
    cache_key TEXT PRIMARY KEY,
    cache_value JSONB NOT NULL,
    updated_at TIMESTAMP DEFAULT now(),
    expires_at TIMESTAMP NOT NULL DEFAULT now() + interval '10 minutes'
);
