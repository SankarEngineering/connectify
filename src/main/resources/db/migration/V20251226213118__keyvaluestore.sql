-- Create an unlogged table designed for multi-structure storage
CREATE UNLOGGED TABLE kv_store (
    collection_key TEXT,         -- The Redis 'Key'
    sub_key TEXT,                -- The Hash 'Field' or Set 'Member'
    value JSONB,                 -- The value (NULL for Sets)
    PRIMARY KEY (collection_key, sub_key)
);

CREATE INDEX idx_kv_collection ON kv_store(collection_key);