ALTER TABLE agent_instance
    ADD COLUMN dashboard_base_url VARCHAR(255),
    ADD COLUMN dashboard_api_key_cipher TEXT,
    ADD COLUMN dashboard_api_key_mask VARCHAR(64),
    ADD COLUMN last_dashboard_checked_at TIMESTAMP,
    ADD COLUMN last_dashboard_latency_ms BIGINT,
    ADD COLUMN last_dashboard_message TEXT;

ALTER TABLE agent_conversation
    ADD COLUMN api_mode VARCHAR(32) NOT NULL DEFAULT 'CHAT_COMPLETIONS',
    ADD COLUMN latest_response_id VARCHAR(128),
    ADD COLUMN latest_dashboard_session_id VARCHAR(128),
    ADD COLUMN logical_root_session_id VARCHAR(128),
    ADD COLUMN logical_tip_session_id VARCHAR(128),
    ADD COLUMN total_input_tokens BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total_output_tokens BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total_tokens BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total_cache_read_tokens BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total_cache_write_tokens BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total_reasoning_tokens BIGINT NOT NULL DEFAULT 0;

CREATE INDEX idx_agent_conv_latest_response
    ON agent_conversation (latest_response_id)
    WHERE latest_response_id IS NOT NULL;

ALTER TABLE agent_message
    ADD COLUMN api_mode VARCHAR(32),
    ADD COLUMN response_id VARCHAR(128),
    ADD COLUMN previous_response_id VARCHAR(128),
    ADD COLUMN response_status VARCHAR(32),
    ADD COLUMN input_tokens BIGINT,
    ADD COLUMN output_tokens BIGINT,
    ADD COLUMN total_tokens BIGINT,
    ADD COLUMN cache_read_tokens BIGINT,
    ADD COLUMN cache_write_tokens BIGINT,
    ADD COLUMN reasoning_tokens BIGINT,
    ADD COLUMN conversation_input_tokens BIGINT,
    ADD COLUMN conversation_output_tokens BIGINT,
    ADD COLUMN conversation_total_tokens BIGINT,
    ADD COLUMN conversation_cache_read_tokens BIGINT,
    ADD COLUMN conversation_cache_write_tokens BIGINT,
    ADD COLUMN conversation_reasoning_tokens BIGINT,
    ADD COLUMN context_length BIGINT,
    ADD COLUMN context_usage_percent NUMERIC(10, 4),
    ADD COLUMN usage_status VARCHAR(32),
    ADD COLUMN raw_stream_response_usage_json TEXT,
    ADD COLUMN dashboard_report_json TEXT;

CREATE INDEX idx_agent_msg_response
    ON agent_message (response_id)
    WHERE response_id IS NOT NULL;

CREATE TABLE agent_response_usage (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL,
    request_message_id BIGINT,
    assistant_message_id BIGINT,
    owner_type VARCHAR(32) NOT NULL,
    owner_id BIGINT NOT NULL,
    scene VARCHAR(64) NOT NULL,
    agent_instance_id BIGINT,
    agent_instance_name_snapshot VARCHAR(128),
    model VARCHAR(128),
    api_mode VARCHAR(32) NOT NULL,
    response_id VARCHAR(128),
    previous_response_id VARCHAR(128),
    response_status VARCHAR(32),
    input_tokens BIGINT NOT NULL DEFAULT 0,
    output_tokens BIGINT NOT NULL DEFAULT 0,
    total_tokens BIGINT NOT NULL DEFAULT 0,
    cache_read_tokens BIGINT NOT NULL DEFAULT 0,
    cache_write_tokens BIGINT NOT NULL DEFAULT 0,
    reasoning_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_input_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_output_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_total_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_cache_read_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_cache_write_tokens BIGINT NOT NULL DEFAULT 0,
    conversation_reasoning_tokens BIGINT NOT NULL DEFAULT 0,
    live_session_id VARCHAR(128),
    logical_root_session_id VARCHAR(128),
    logical_tip_session_id VARCHAR(128),
    compression_count INTEGER,
    context_length BIGINT,
    context_usage_percent NUMERIC(10, 4),
    usage_source VARCHAR(32) NOT NULL,
    usage_status VARCHAR(32) NOT NULL,
    raw_stream_response_usage_json TEXT,
    billing_usage_json TEXT,
    dashboard_report_json TEXT,
    billing_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    billed_at TIMESTAMP,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agent_response_usage_conversation
        FOREIGN KEY (conversation_id) REFERENCES agent_conversation(id),
    CONSTRAINT fk_agent_response_usage_request_message
        FOREIGN KEY (request_message_id) REFERENCES agent_message(id),
    CONSTRAINT fk_agent_response_usage_assistant_message
        FOREIGN KEY (assistant_message_id) REFERENCES agent_message(id)
);

CREATE UNIQUE INDEX uk_agent_response_usage_response_id
    ON agent_response_usage (response_id)
    WHERE response_id IS NOT NULL AND is_deleted = 0;

CREATE UNIQUE INDEX uk_agent_response_usage_assistant_message
    ON agent_response_usage (assistant_message_id)
    WHERE assistant_message_id IS NOT NULL AND is_deleted = 0;

CREATE INDEX idx_agent_response_usage_conversation_time
    ON agent_response_usage (conversation_id, create_time DESC);

CREATE INDEX idx_agent_response_usage_owner_scene_time
    ON agent_response_usage (owner_type, owner_id, scene, create_time DESC);

CREATE INDEX idx_agent_response_usage_billing_status
    ON agent_response_usage (billing_status, create_time ASC);

CREATE INDEX idx_agent_response_usage_agent_instance_time
    ON agent_response_usage (agent_instance_id, create_time DESC);
