CREATE TABLE user_credit (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    balance BIGINT NOT NULL DEFAULT 0,
    total_earned BIGINT NOT NULL DEFAULT 0,
    total_spent BIGINT NOT NULL DEFAULT 0,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_credit_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE INDEX idx_user_credit_user_id ON user_credit (user_id);

CREATE TABLE credit_transaction (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(32) NOT NULL,
    amount BIGINT NOT NULL,
    balance_before BIGINT NOT NULL,
    balance_after BIGINT NOT NULL,
    source VARCHAR(32) NOT NULL DEFAULT 'cdk',
    reference_id VARCHAR(128),
    description VARCHAR(255),
    operator_id BIGINT,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_transaction_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE INDEX idx_credit_tx_user_id ON credit_transaction (user_id);
CREATE INDEX idx_credit_tx_type ON credit_transaction (type);
CREATE INDEX idx_credit_tx_source ON credit_transaction (source);
CREATE INDEX idx_credit_tx_create_time ON credit_transaction (create_time);

CREATE TABLE cdk_code (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(64) NOT NULL,
    credits BIGINT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'unused',
    batch_no VARCHAR(64),
    used_by BIGINT,
    used_time TIMESTAMP,
    created_by BIGINT NOT NULL,
    remark VARCHAR(255),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cdk_created_by FOREIGN KEY (created_by) REFERENCES admin_user(id)
);

CREATE UNIQUE INDEX uk_cdk_code ON cdk_code (code) WHERE is_deleted = 0;
CREATE INDEX idx_cdk_status ON cdk_code (status);
CREATE INDEX idx_cdk_batch_no ON cdk_code (batch_no);
CREATE INDEX idx_cdk_created_by ON cdk_code (created_by);
CREATE INDEX idx_cdk_used_by ON cdk_code (used_by);
