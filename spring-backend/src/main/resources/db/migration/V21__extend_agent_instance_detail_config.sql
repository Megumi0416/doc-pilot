ALTER TABLE agent_instance
    ADD COLUMN model_name VARCHAR(255),
    ADD COLUMN model_provider VARCHAR(100),
    ADD COLUMN model_base_url VARCHAR(500),
    ADD COLUMN model_api_mode VARCHAR(80),
    ADD COLUMN model_context_length BIGINT,
    ADD COLUMN model_config_json TEXT,
    ADD COLUMN input_credit_per_1k_tokens NUMERIC(18, 6) NOT NULL DEFAULT 0,
    ADD COLUMN output_credit_per_1k_tokens NUMERIC(18, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_read_credit_per_1k_tokens NUMERIC(18, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_write_credit_per_1k_tokens NUMERIC(18, 6) NOT NULL DEFAULT 0,
    ADD COLUMN system_prompt TEXT;

UPDATE agent_instance
SET model_name = default_model
WHERE model_name IS NULL
  AND default_model IS NOT NULL;

CREATE INDEX idx_agent_instance_model_provider
    ON agent_instance (model_provider)
    WHERE is_deleted = 0;

CREATE INDEX idx_agent_instance_dashboard_checked
    ON agent_instance (last_dashboard_checked_at DESC)
    WHERE is_deleted = 0;
