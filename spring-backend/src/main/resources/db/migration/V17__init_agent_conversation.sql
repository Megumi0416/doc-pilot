CREATE TABLE agent_conversation (
    id BIGSERIAL PRIMARY KEY,
    owner_type VARCHAR(32) NOT NULL,
    owner_id BIGINT NOT NULL,
    scene VARCHAR(64) NOT NULL,
    title VARCHAR(128) NOT NULL DEFAULT '新会话',
    model VARCHAR(128),
    message_count INTEGER NOT NULL DEFAULT 0,
    last_message_at TIMESTAMP,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_agent_conv_owner_scene_last_message
    ON agent_conversation (owner_type, owner_id, scene, last_message_at DESC);
CREATE INDEX idx_agent_conv_owner_scene_update_time
    ON agent_conversation (owner_type, owner_id, scene, update_time DESC);

CREATE TABLE agent_message (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL,
    role VARCHAR(32) NOT NULL,
    content TEXT,
    reasoning_content TEXT,
    tool_calls_json TEXT,
    model VARCHAR(128),
    error_message TEXT,
    message_order INTEGER NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agent_message_conversation
        FOREIGN KEY (conversation_id) REFERENCES agent_conversation(id)
);

CREATE INDEX idx_agent_msg_conversation_order
    ON agent_message (conversation_id, message_order);
