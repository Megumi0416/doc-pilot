COMMENT ON COLUMN agent_instance.workspace_path IS '默认父工作路径（服务器文件系统绝对路径），会话运行时在该目录下创建独立工作路径';

COMMENT ON COLUMN agent_instance.system_prompt IS '系统提示词模板，支持在会话运行时填充占位符';
