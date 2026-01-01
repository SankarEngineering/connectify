-- 1. Create the table
-- Consider adding 'UNLOGGED' after 'TABLE' if you prioritize
-- speed over 100% crash recovery for the queue itself.
CREATE UNLOGGED TABLE event_outbox (
                              id BIGSERIAL PRIMARY KEY,
                              topic VARCHAR(255) NOT NULL,
                              payload TEXT NOT NULL,
                              processed BOOLEAN DEFAULT FALSE,
                              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create a Partial Index
-- This is CRITICAL for performance. It ignores all the 'processed' rows
-- and only keeps the 'unprocessed' ones in the index tree.
CREATE INDEX idx_event_outbox_unprocessed
    ON event_outbox (id ASC)
    WHERE processed = FALSE;

-- 3. Optional: Index on topic for targeted consumers
CREATE INDEX idx_event_outbox_topic
    ON event_outbox (topic)
    WHERE processed = FALSE;