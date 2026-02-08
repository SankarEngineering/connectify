-- Add thumbnail storage key for video attachments
ALTER TABLE attachments ADD COLUMN thumbnail_storage_key VARCHAR(500);

