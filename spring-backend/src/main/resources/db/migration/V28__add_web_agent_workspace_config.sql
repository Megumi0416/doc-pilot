ALTER TABLE agent_instance
    ADD COLUMN web_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN web_default BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN agent_instance.web_enabled IS '是否允许前台用户工作台使用';
COMMENT ON COLUMN agent_instance.web_default IS '是否作为前台用户工作台默认Agent实例';

CREATE INDEX idx_agent_instance_web_enabled_default
    ON agent_instance (web_enabled, web_default, sort_order ASC, id ASC)
    WHERE is_deleted = 0;
