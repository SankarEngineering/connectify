-- workspace_members policies that SELECT the same table recurse once FORCE RLS
-- applies to connectify_app. SECURITY DEFINER helpers read membership as the
-- migration owner (postgres) and still key off current_app_user_id(), so the
-- check is unchanged: you only match your own rows.

CREATE OR REPLACE FUNCTION current_app_user_id() RETURNS BIGINT
LANGUAGE plpgsql
VOLATILE
AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_user_id', true), '')::BIGINT;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION is_workspace_member(p_workspace_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM workspace_members
        WHERE workspace_id = p_workspace_id
          AND user_id = current_app_user_id()
    );
$$;

CREATE OR REPLACE FUNCTION is_workspace_admin(p_workspace_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM workspace_members
        WHERE workspace_id = p_workspace_id
          AND user_id = current_app_user_id()
          AND role IN ('OWNER', 'ADMIN')
    );
$$;

REVOKE ALL ON FUNCTION current_app_user_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION current_app_user_id() TO connectify_app;
REVOKE ALL ON FUNCTION is_workspace_member(BIGINT) FROM PUBLIC;
REVOKE ALL ON FUNCTION is_workspace_admin(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_workspace_member(BIGINT) TO connectify_app;
GRANT EXECUTE ON FUNCTION is_workspace_admin(BIGINT) TO connectify_app;

DROP POLICY IF EXISTS workspace_members_select_policy ON workspace_members;
CREATE POLICY workspace_members_select_policy ON workspace_members
    FOR SELECT
    USING (
        user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT
        OR is_workspace_member(workspace_id)
    );

DROP POLICY IF EXISTS workspace_members_insert_policy ON workspace_members;
CREATE POLICY workspace_members_insert_policy ON workspace_members
    FOR INSERT
    WITH CHECK (
        user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT
        OR is_workspace_admin(workspace_id)
    );

DROP POLICY IF EXISTS workspace_members_delete_policy ON workspace_members;
CREATE POLICY workspace_members_delete_policy ON workspace_members
    FOR DELETE
    USING (
        user_id = current_app_user_id()
        OR is_workspace_admin(workspace_id)
    );
