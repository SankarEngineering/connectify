CREATE TRIGGER messages_search_vector_update
    BEFORE INSERT OR
UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION tsvector_update_trigger(
    search_vector,
    'pg_catalog.simple',
    content
    );

UPDATE messages
SET search_vector = to_tsvector('simple', content);