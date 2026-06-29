ALTER TABLE agent_instance
    ADD COLUMN web_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN web_default BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN agent_instance.web_enabled IS '是否允许前台用户工作台使用';
COMMENT ON COLUMN agent_instance.web_default IS '是否作为前台用户工作台默认Agent实例';

CREATE INDEX idx_agent_instance_web_enabled_default
    ON agent_instance (web_enabled, web_default, sort_order ASC, id ASC)
    WHERE is_deleted = 0;

ALTER TABLE agent_message
    ADD COLUMN files_json TEXT;

COMMENT ON COLUMN agent_message.files_json IS '消息中识别出的文件块JSON';

CREATE TABLE agent_file (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL,
    owner_type VARCHAR(32) NOT NULL,
    owner_id BIGINT NOT NULL,
    file_role VARCHAR(32) NOT NULL,
    original_name VARCHAR(255),
    stored_name VARCHAR(255) NOT NULL,
    relative_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(255),
    size_bytes BIGINT,
    source_message_id BIGINT,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agent_file_conversation
        FOREIGN KEY (conversation_id) REFERENCES agent_conversation(id)
);

COMMENT ON TABLE agent_file IS 'Agent会话文件记录';
COMMENT ON COLUMN agent_file.file_role IS '文件角色：UPLOAD 用户上传，OUTPUT Agent生成';
COMMENT ON COLUMN agent_file.relative_path IS '相对于当前会话工作目录的路径';

CREATE INDEX idx_agent_file_conversation_role
    ON agent_file (conversation_id, file_role, create_time DESC)
    WHERE is_deleted = 0;

CREATE INDEX idx_agent_file_owner_conversation
    ON agent_file (owner_type, owner_id, conversation_id)
    WHERE is_deleted = 0;
