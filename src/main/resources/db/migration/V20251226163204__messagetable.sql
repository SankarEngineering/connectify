CREATE TABLE messages
(
    id           BIGINT    NOT NULL DEFAULT nextval('common_seq_gen'),
    user_id      BIGINT    NOT NULL,
    to_user_id   BIGINT    NOT NULL,
    message      TEXT,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP,
    CONSTRAINT pk_messages PRIMARY KEY (id),
    CONSTRAINT fk_messages_sender FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_messages_receiver FOREIGN KEY (to_user_id) REFERENCES users (id)
);

-- Indexes for performance
CREATE INDEX idx_messages_user_id ON messages (user_id);
CREATE INDEX idx_messages_to_user_id ON messages (to_user_id);