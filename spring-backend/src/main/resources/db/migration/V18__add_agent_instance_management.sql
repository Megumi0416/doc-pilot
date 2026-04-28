CREATE TABLE agent_instance (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    code VARCHAR(64) NOT NULL,
    description TEXT,
    base_url VARCHAR(255) NOT NULL,
    api_key_cipher TEXT NOT NULL,
    api_key_mask VARCHAR(64) NOT NULL,
    default_model VARCHAR(128),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    health_status VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
    last_health_checked_at TIMESTAMP,
    last_health_latency_ms BIGINT,
    last_health_message TEXT,
    last_models_json TEXT,
    sort_order INTEGER NOT NULL DEFAULT 100,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uk_agent_instance_code_active
    ON agent_instance (code)
    WHERE is_deleted = 0;
CREATE INDEX idx_agent_instance_enabled_health
    ON agent_instance (enabled, health_status)
    WHERE is_deleted = 0;
CREATE INDEX idx_agent_instance_update_time
    ON agent_instance (update_time DESC)
    WHERE is_deleted = 0;
CREATE INDEX idx_agent_instance_sort_order
    ON agent_instance (sort_order ASC, update_time DESC)
    WHERE is_deleted = 0;

CREATE TABLE agent_instance_health_log (
    id BIGSERIAL PRIMARY KEY,
    agent_instance_id BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    latency_ms BIGINT,
    message TEXT,
    checked_by BIGINT,
    checked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agent_instance_health_log_instance
        FOREIGN KEY (agent_instance_id) REFERENCES agent_instance(id)
);

CREATE INDEX idx_agent_instance_health_log_instance_checked_at
    ON agent_instance_health_log (agent_instance_id, checked_at DESC);

ALTER TABLE agent_conversation
    ADD COLUMN agent_instance_id BIGINT;

CREATE INDEX idx_agent_conv_agent_instance
    ON agent_conversation (agent_instance_id);

ALTER TABLE agent_message
    ADD COLUMN agent_instance_id BIGINT,
    ADD COLUMN agent_instance_name_snapshot VARCHAR(128);

CREATE INDEX idx_agent_msg_agent_instance_create_time
    ON agent_message (agent_instance_id, create_time DESC);
CREATE INDEX idx_agent_msg_conversation_agent_order
    ON agent_message (conversation_id, agent_instance_id, message_order);
