-- Non-superuser app role so FORCE RLS actually applies (postgres superuser always bypasses).
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'connectify_app') THEN
        CREATE ROLE connectify_app LOGIN PASSWORD 'connectify_app'
            NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
    END IF;
END
$$;

DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO connectify_app', current_database());
END
$$;

GRANT USAGE ON SCHEMA public TO connectify_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO connectify_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO connectify_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO connectify_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO connectify_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO connectify_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO connectify_app;

DO $$
DECLARE
    enum_type record;
BEGIN
    FOR enum_type IN
        SELECT t.typname
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public' AND t.typtype = 'e'
    LOOP
        EXECUTE format('GRANT USAGE ON TYPE %I TO connectify_app', enum_type.typname);
    END LOOP;
END
$$;

-- Owner still bypasses ENABLE RLS; FORCE applies to the table owner. Superusers still bypass.
ALTER TABLE workspace_members FORCE ROW LEVEL SECURITY;
ALTER TABLE channels FORCE ROW LEVEL SECURITY;
ALTER TABLE channel_members FORCE ROW LEVEL SECURITY;
ALTER TABLE messages FORCE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE invite_links FORCE ROW LEVEL SECURITY;

ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments FORCE ROW LEVEL SECURITY;

CREATE POLICY attachments_select_policy ON attachments
    FOR SELECT
    USING (
        message_id IN (
            SELECT m.id FROM messages m
            JOIN channel_members cm ON cm.channel_id = m.channel_id
            WHERE cm.user_id = current_app_user_id()
        )
    );

CREATE POLICY attachments_insert_policy ON attachments
    FOR INSERT
    WITH CHECK (
        message_id IN (
            SELECT m.id FROM messages m
            JOIN channel_members cm ON cm.channel_id = m.channel_id
            WHERE cm.user_id = current_app_user_id()
        )
    );

CREATE POLICY attachments_update_policy ON attachments
    FOR UPDATE
    USING (
        message_id IN (
            SELECT m.id FROM messages m
            JOIN channel_members cm ON cm.channel_id = m.channel_id
            WHERE cm.user_id = current_app_user_id()
        )
    );

-- Trusted in-process workers (email/message queues) set app.system=true.
CREATE POLICY workspace_members_system_bypass ON workspace_members FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY channels_system_bypass ON channels FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY channel_members_system_bypass ON channel_members FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY messages_system_bypass ON messages FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY notifications_system_bypass ON notifications FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY invite_links_system_bypass ON invite_links FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');

CREATE POLICY attachments_system_bypass ON attachments FOR ALL
    USING (COALESCE(current_setting('app.system', true), '') = 'true')
    WITH CHECK (COALESCE(current_setting('app.system', true), '') = 'true');
