-- 从 agent_instance 删除 Dashboard 相关列
ALTER TABLE agent_instance
    DROP COLUMN IF EXISTS dashboard_base_url,
    DROP COLUMN IF EXISTS dashboard_api_key_cipher,
    DROP COLUMN IF EXISTS dashboard_api_key_mask,
    DROP COLUMN IF EXISTS last_dashboard_checked_at,
    DROP COLUMN IF EXISTS last_dashboard_latency_ms,
    DROP COLUMN IF EXISTS last_dashboard_message;

-- 删除 V21 创建的 Dashboard 索引
DROP INDEX IF EXISTS idx_agent_instance_dashboard_checked;

-- 从 agent_conversation 删除 Dashboard 会话 ID
ALTER TABLE agent_conversation
    DROP COLUMN IF EXISTS latest_dashboard_session_id;

-- 从 agent_message 删除 Dashboard 报告 JSON
ALTER TABLE agent_message
    DROP COLUMN IF EXISTS dashboard_report_json;

-- 从 agent_response_usage 删除 Dashboard 相关列
ALTER TABLE agent_response_usage
    DROP COLUMN IF EXISTS live_session_id,
    DROP COLUMN IF EXISTS dashboard_report_json;
