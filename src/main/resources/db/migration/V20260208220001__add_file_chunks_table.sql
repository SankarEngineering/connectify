-- Create table for storing file chunks in PostgreSQL
-- This allows storing large files as binary chunks directly in the database

CREATE TABLE file_chunks (
    id BIGSERIAL PRIMARY KEY,
    storage_key VARCHAR(500) NOT NULL,
    chunk_index INTEGER NOT NULL,
    chunk_data BYTEA NOT NULL,
    chunk_size INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Composite unique constraint to ensure no duplicate chunks
    CONSTRAINT uk_file_chunks_key_index UNIQUE (storage_key, chunk_index)
);

-- Create index for fast retrieval by storage key
CREATE INDEX idx_file_chunks_storage_key ON file_chunks(storage_key);

-- Create metadata table for file information
CREATE TABLE file_metadata (
    id BIGSERIAL PRIMARY KEY,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    file_name VARCHAR(500),
    mime_type VARCHAR(100),
    total_size BIGINT NOT NULL,
    total_chunks INTEGER NOT NULL,
    chunk_size INTEGER NOT NULL DEFAULT 1048576, -- 1MB default chunk size
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT uk_file_metadata_storage_key UNIQUE (storage_key)
);

-- Create index for metadata lookup
CREATE INDEX idx_file_metadata_storage_key ON file_metadata(storage_key);

-- Add comment explaining the design
COMMENT ON TABLE file_chunks IS 'Stores binary file data in chunks for PostgreSQL-based file storage';
COMMENT ON TABLE file_metadata IS 'Stores metadata about files stored in file_chunks table';
COMMENT ON COLUMN file_chunks.chunk_data IS 'Binary chunk data, typically 1MB per chunk';

