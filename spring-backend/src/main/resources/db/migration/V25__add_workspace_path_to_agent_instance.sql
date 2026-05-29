ALTER TABLE agent_instance
    ADD COLUMN workspace_path VARCHAR(500);

COMMENT ON COLUMN agent_instance.workspace_path IS '工作目录路径（服务器文件系统路径），用于文件传输API';
