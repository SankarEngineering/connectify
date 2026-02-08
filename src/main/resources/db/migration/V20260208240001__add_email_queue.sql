-- Email Queue for processing emails asynchronously with retry support
CREATE TYPE email_queue_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE email_type AS ENUM ('VERIFICATION', 'PASSWORD_RESET', 'NOTIFICATION', 'WELCOME');

CREATE TABLE email_queue (
    id              BIGSERIAL               PRIMARY KEY,
    email_type      email_type              NOT NULL,
    to_email        VARCHAR(255)            NOT NULL,
    subject         VARCHAR(500)            NOT NULL,
    body            TEXT                    NOT NULL,
    status          email_queue_status      NOT NULL DEFAULT 'PENDING',
    retry_count     INT                     NOT NULL DEFAULT 0,
    max_retries     INT                     NOT NULL DEFAULT 3,
    error_message   TEXT,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMPTZ,
    next_retry_at   TIMESTAMPTZ
);

-- Index for efficient queue processing
CREATE INDEX idx_email_queue_status_created ON email_queue(status, created_at) WHERE status = 'PENDING';
CREATE INDEX idx_email_queue_retry ON email_queue(status, next_retry_at) WHERE status = 'FAILED';

