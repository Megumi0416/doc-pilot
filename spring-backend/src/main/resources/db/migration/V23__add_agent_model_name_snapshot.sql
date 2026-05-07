ALTER TABLE agent_response_usage
    ADD COLUMN model_name_snapshot VARCHAR(128);

ALTER TABLE agent_message
    ADD COLUMN model_name_snapshot VARCHAR(128);

UPDATE agent_response_usage u
SET model_name_snapshot = i.model_name
FROM agent_instance i
WHERE u.agent_instance_id = i.id
  AND u.model_name_snapshot IS NULL;

UPDATE agent_message m
SET model_name_snapshot = i.model_name
FROM agent_instance i
WHERE m.agent_instance_id = i.id
  AND m.model_name_snapshot IS NULL;

CREATE INDEX idx_agent_response_usage_model_name_time
    ON agent_response_usage (model_name_snapshot, create_time DESC);
