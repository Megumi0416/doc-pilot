CREATE TABLE llm_model_config (
    id BIGSERIAL PRIMARY KEY,
    provider VARCHAR(64) NOT NULL,
    display_name VARCHAR(128) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    base_url VARCHAR(255) NOT NULL,
    api_key_cipher TEXT NOT NULL,
    api_key_mask VARCHAR(64) NOT NULL,
    protocol_type VARCHAR(32) NOT NULL,
    remark TEXT,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 100,
    input_points_per_1k_token BIGINT NOT NULL DEFAULT 0,
    output_points_per_1k_token BIGINT NOT NULL DEFAULT 0,
    last_models_json TEXT,
    last_discovered_at TIMESTAMP,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    create_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uk_llm_model_cfg_provider_model_base_url_active
    ON llm_model_config (provider, model_name, base_url)
    WHERE is_deleted = 0;
CREATE INDEX idx_llm_model_cfg_enabled_sort_order
    ON llm_model_config (enabled, sort_order ASC, update_time DESC)
    WHERE is_deleted = 0;
CREATE INDEX idx_llm_model_cfg_update_time
    ON llm_model_config (update_time DESC)
    WHERE is_deleted = 0;
