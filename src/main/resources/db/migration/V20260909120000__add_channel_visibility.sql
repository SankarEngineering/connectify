-- Public vs private named channels. DMs and groups are private by definition.
ALTER TABLE channels
    ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE channels
SET is_private = TRUE
WHERE type IN ('DM', 'GROUP');

COMMENT ON COLUMN channels.is_private IS
    'When true, only channel members may list, join, or post. Public channels are visible to all workspace members.';
