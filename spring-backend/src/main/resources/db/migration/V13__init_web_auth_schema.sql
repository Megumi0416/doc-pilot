CREATE TABLE user_account (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    password VARCHAR(255) NOT NULL,
    nickname VARCHAR(64) NOT NULL,
    email VARCHAR(128),
    phone VARCHAR(32),
    avatar VARCHAR(255),
    status INTEGER NOT NULL DEFAULT 1,
    last_login_time TIMESTAMP,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uk_user_account_username ON user_account (username);
CREATE UNIQUE INDEX uk_user_account_email ON user_account (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX uk_user_account_phone ON user_account (phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_user_account_status ON user_account (status);
CREATE INDEX idx_user_account_deleted ON user_account (is_deleted);

CREATE TABLE user_login_log (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    username VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    ip VARCHAR(64),
    user_agent TEXT,
    message VARCHAR(255),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_login_log_user_id ON user_login_log (user_id);
CREATE INDEX idx_user_login_log_username ON user_login_log (username);
CREATE INDEX idx_user_login_log_create_time ON user_login_log (create_time);
