ALTER TABLE agent_response_usage
    ADD COLUMN input_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN output_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_read_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_write_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN total_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN input_rate_per_1k_tokens NUMERIC(18, 6),
    ADD COLUMN output_rate_per_1k_tokens NUMERIC(18, 6),
    ADD COLUMN cache_read_rate_per_1k_tokens NUMERIC(18, 6),
    ADD COLUMN cache_write_rate_per_1k_tokens NUMERIC(18, 6);

ALTER TABLE agent_message
    ADD COLUMN input_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN output_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_read_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN cache_write_credits NUMERIC(20, 6) NOT NULL DEFAULT 0,
    ADD COLUMN total_credits NUMERIC(20, 6) NOT NULL DEFAULT 0;

ALTER TABLE agent_conversation
    ADD COLUMN total_credits NUMERIC(20, 6) NOT NULL DEFAULT 0;

UPDATE agent_response_usage u
SET input_rate_per_1k_tokens = i.input_credit_per_1k_tokens,
    output_rate_per_1k_tokens = i.output_credit_per_1k_tokens,
    cache_read_rate_per_1k_tokens = i.cache_read_credit_per_1k_tokens,
    cache_write_rate_per_1k_tokens = i.cache_write_credit_per_1k_tokens,
    input_credits = ROUND(COALESCE(u.input_tokens, 0) * COALESCE(i.input_credit_per_1k_tokens, 0) / 1000, 6),
    output_credits = ROUND(COALESCE(u.output_tokens, 0) * COALESCE(i.output_credit_per_1k_tokens, 0) / 1000, 6),
    cache_read_credits = ROUND(COALESCE(u.cache_read_tokens, 0) * COALESCE(i.cache_read_credit_per_1k_tokens, 0) / 1000, 6),
    cache_write_credits = ROUND(COALESCE(u.cache_write_tokens, 0) * COALESCE(i.cache_write_credit_per_1k_tokens, 0) / 1000, 6)
FROM agent_instance i
WHERE u.agent_instance_id = i.id;

UPDATE agent_response_usage
SET total_credits = input_credits + output_credits + cache_read_credits + cache_write_credits;

UPDATE agent_message m
SET input_credits = ROUND(COALESCE(m.input_tokens, 0) * COALESCE(i.input_credit_per_1k_tokens, 0) / 1000, 6),
    output_credits = ROUND(COALESCE(m.output_tokens, 0) * COALESCE(i.output_credit_per_1k_tokens, 0) / 1000, 6),
    cache_read_credits = ROUND(COALESCE(m.cache_read_tokens, 0) * COALESCE(i.cache_read_credit_per_1k_tokens, 0) / 1000, 6),
    cache_write_credits = ROUND(COALESCE(m.cache_write_tokens, 0) * COALESCE(i.cache_write_credit_per_1k_tokens, 0) / 1000, 6)
FROM agent_instance i
WHERE m.agent_instance_id = i.id;

UPDATE agent_message
SET total_credits = input_credits + output_credits + cache_read_credits + cache_write_credits;

UPDATE agent_conversation c
SET total_credits = COALESCE((
    SELECT SUM(u.total_credits)
    FROM agent_response_usage u
    WHERE u.conversation_id = c.id
      AND u.is_deleted = 0
), 0);

CREATE INDEX idx_agent_response_usage_model_time
    ON agent_response_usage (model, create_time DESC);
