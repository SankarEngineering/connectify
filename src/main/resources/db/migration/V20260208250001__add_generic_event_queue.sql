-- Generic Event Queue for processing all async events
-- This replaces separate message_queue and email_queue tables

CREATE TYPE event_queue_type AS ENUM ('MESSAGE', 'EMAIL', 'NOTIFICATION');
CREATE TYPE event_queue_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE event_queue (
    id              BIGSERIAL               PRIMARY KEY,
    event_type      event_queue_type        NOT NULL,
    status          event_queue_status      NOT NULL DEFAULT 'PENDING',
    payload         JSONB                   NOT NULL,
    reference_id    BIGINT,
    reference_type  VARCHAR(50),
    retry_count     INT                     NOT NULL DEFAULT 0,
    max_retries     INT                     NOT NULL DEFAULT 3,
    error_message   TEXT,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMPTZ,
    next_retry_at   TIMESTAMPTZ
);

ALTER SEQUENCE event_queue_id_seq RESTART WITH 1000000000;

-- Indexes for efficient queue processing
CREATE INDEX idx_event_queue_status_type ON event_queue(status, event_type, created_at) WHERE status = 'PENDING';
CREATE INDEX idx_event_queue_retry ON event_queue(status, next_retry_at) WHERE status = 'FAILED';
CREATE INDEX idx_event_queue_reference ON event_queue(reference_type, reference_id);

-- Migrate existing email_queue data to event_queue
INSERT INTO event_queue (event_type, status, payload, reference_id, reference_type, retry_count, max_retries, error_message, created_at, processed_at, next_retry_at)
SELECT 
    'EMAIL'::event_queue_type,
    CASE status::text
        WHEN 'PENDING' THEN 'PENDING'::event_queue_status
        WHEN 'PROCESSING' THEN 'PROCESSING'::event_queue_status
        WHEN 'COMPLETED' THEN 'COMPLETED'::event_queue_status
        WHEN 'FAILED' THEN 'FAILED'::event_queue_status
    END,
    jsonb_build_object(
        'emailType', email_type::text,
        'toEmail', to_email,
        'subject', subject,
        'body', body
    ),
    NULL,
    'EMAIL',
    retry_count,
    max_retries,
    error_message,
    created_at,
    processed_at,
    next_retry_at
FROM email_queue;

-- Migrate existing message_queue data to event_queue
INSERT INTO event_queue (event_type, status, payload, reference_id, reference_type, retry_count, max_retries, error_message, created_at, processed_at, next_retry_at)
SELECT 
    'MESSAGE'::event_queue_type,
    CASE status::text
        WHEN 'PENDING' THEN 'PENDING'::event_queue_status
        WHEN 'PROCESSING' THEN 'PROCESSING'::event_queue_status
        WHEN 'COMPLETED' THEN 'COMPLETED'::event_queue_status
        WHEN 'FAILED' THEN 'FAILED'::event_queue_status
    END,
    jsonb_build_object('messageId', message_id),
    message_id,
    'MESSAGE',
    retry_count,
    3,
    error_message,
    created_at,
    processed_at,
    NULL
FROM message_queue;

-- Drop old tables (keeping them for now, can be dropped in a future migration)
-- DROP TABLE email_queue;
-- DROP TABLE message_queue;

