-- Row Level Security (RLS) for workspace isolation
-- This ensures users can only access resources within workspaces they are members of

-- Enable RLS on workspace_members table
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

-- Enable RLS on channels table
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

-- Enable RLS on channel_members table
ALTER TABLE channel_members ENABLE ROW LEVEL SECURITY;

-- Enable RLS on messages table
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Enable RLS on notifications table
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Enable RLS on invite_links table
ALTER TABLE invite_links ENABLE ROW LEVEL SECURITY;

-- Create a function to get the current user ID from session variable
CREATE OR REPLACE FUNCTION current_app_user_id() RETURNS BIGINT AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_user_id', true), '')::BIGINT;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Policy for workspace_members: Users can only see memberships for workspaces they belong to
CREATE POLICY workspace_members_select_policy ON workspace_members
    FOR SELECT
    USING (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id()
        )
    );

CREATE POLICY workspace_members_insert_policy ON workspace_members
    FOR INSERT
    WITH CHECK (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id() 
            AND wm.role IN ('OWNER', 'ADMIN')
        )
        OR user_id = current_app_user_id() -- Allow users to join workspaces (via invite)
    );

CREATE POLICY workspace_members_delete_policy ON workspace_members
    FOR DELETE
    USING (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id() 
            AND wm.role IN ('OWNER', 'ADMIN')
        )
        OR user_id = current_app_user_id() -- Users can leave workspaces
    );

-- Policy for channels: Users can only see channels in workspaces they belong to
CREATE POLICY channels_select_policy ON channels
    FOR SELECT
    USING (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id()
        )
    );

CREATE POLICY channels_insert_policy ON channels
    FOR INSERT
    WITH CHECK (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id()
        )
    );

CREATE POLICY channels_update_policy ON channels
    FOR UPDATE
    USING (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id()
        )
    );

-- Policy for channel_members: Users can only see channel memberships for channels they can access
CREATE POLICY channel_members_select_policy ON channel_members
    FOR SELECT
    USING (
        channel_id IN (
            SELECT c.id FROM channels c
            JOIN workspace_members wm ON c.workspace_id = wm.workspace_id
            WHERE wm.user_id = current_app_user_id()
        )
    );

CREATE POLICY channel_members_insert_policy ON channel_members
    FOR INSERT
    WITH CHECK (
        channel_id IN (
            SELECT c.id FROM channels c
            JOIN workspace_members wm ON c.workspace_id = wm.workspace_id
            WHERE wm.user_id = current_app_user_id()
        )
    );

CREATE POLICY channel_members_update_policy ON channel_members
    FOR UPDATE
    USING (
        channel_id IN (
            SELECT c.id FROM channels c
            JOIN workspace_members wm ON c.workspace_id = wm.workspace_id
            WHERE wm.user_id = current_app_user_id()
        )
    );

-- Policy for messages: Users can only see messages in channels they are members of
CREATE POLICY messages_select_policy ON messages
    FOR SELECT
    USING (
        channel_id IN (
            SELECT cm.channel_id FROM channel_members cm 
            WHERE cm.user_id = current_app_user_id()
        )
    );

CREATE POLICY messages_insert_policy ON messages
    FOR INSERT
    WITH CHECK (
        channel_id IN (
            SELECT cm.channel_id FROM channel_members cm 
            WHERE cm.user_id = current_app_user_id()
        )
        AND sender_id = current_app_user_id()
    );

-- Policy for notifications: Users can only see their own notifications
CREATE POLICY notifications_select_policy ON notifications
    FOR SELECT
    USING (user_id = current_app_user_id());

CREATE POLICY notifications_insert_policy ON notifications
    FOR INSERT
    WITH CHECK (true); -- System can create notifications for any user

CREATE POLICY notifications_update_policy ON notifications
    FOR UPDATE
    USING (user_id = current_app_user_id());

-- Policy for invite_links: Users can only see invite links for workspaces they admin
CREATE POLICY invite_links_select_policy ON invite_links
    FOR SELECT
    USING (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id() 
            AND wm.role IN ('OWNER', 'ADMIN')
        )
    );

CREATE POLICY invite_links_insert_policy ON invite_links
    FOR INSERT
    WITH CHECK (
        workspace_id IN (
            SELECT wm.workspace_id FROM workspace_members wm 
            WHERE wm.user_id = current_app_user_id() 
            AND wm.role IN ('OWNER', 'ADMIN')
        )
    );

