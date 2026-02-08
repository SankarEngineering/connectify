-- Add storage-related fields to attachments table
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_name VARCHAR(255);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS storage_key VARCHAR(500);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS storage_type VARCHAR(50) DEFAULT 'LOCAL';

-- Add index for storage key lookups
CREATE INDEX IF NOT EXISTS idx_attachments_storage_key ON attachments(storage_key);

-- Update existing rows to have default storage type
UPDATE attachments SET storage_type = 'LOCAL' WHERE storage_type IS NULL;

