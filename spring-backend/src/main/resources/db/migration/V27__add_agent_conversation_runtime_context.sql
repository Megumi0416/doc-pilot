ALTER TABLE agent_conversation
    ADD COLUMN workspace_path VARCHAR(500),
    ADD COLUMN system_prompt_snapshot TEXT;

COMMENT ON COLUMN agent_conversation.workspace_path IS '会话实际工作路径（服务器文件系统绝对路径）';
COMMENT ON COLUMN agent_conversation.system_prompt_snapshot IS '会话创建时渲染后的系统提示词快照';
