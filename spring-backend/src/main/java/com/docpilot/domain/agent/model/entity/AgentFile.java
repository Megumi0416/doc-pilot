package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Schema(description = "Agent会话文件记录")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_file")
public class AgentFile extends BaseEntity {

    @Schema(description = "会话ID")
    private Long conversationId;

    @Schema(description = "归属类型")
    private String ownerType;

    @Schema(description = "归属主体ID")
    private Long ownerId;

    @Schema(description = "文件角色：UPLOAD 用户上传，OUTPUT Agent生成")
    private String fileRole;

    @Schema(description = "用户原始文件名")
    private String originalName;

    @Schema(description = "安全存储文件名")
    private String storedName;

    @Schema(description = "相对于当前会话工作目录的路径")
    private String relativePath;

    @Schema(description = "MIME类型")
    private String mimeType;

    @Schema(description = "文件大小（字节）")
    private Long sizeBytes;

    @Schema(description = "来源消息ID")
    private Long sourceMessageId;
}
