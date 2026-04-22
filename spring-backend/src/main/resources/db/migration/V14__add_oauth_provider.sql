CREATE TABLE user_oauth_provider (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    provider VARCHAR(32) NOT NULL,
    provider_uid VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    nickname VARCHAR(128),
    avatar_url VARCHAR(512),
    raw_user_meta JSONB,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_oauth_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE UNIQUE INDEX uk_oauth_provider_uid
    ON user_oauth_provider (provider, provider_uid) WHERE is_deleted = 0;

CREATE INDEX idx_oauth_user_id ON user_oauth_provider (user_id);

ALTER TABLE user_account ALTER COLUMN password DROP NOT NULL;
