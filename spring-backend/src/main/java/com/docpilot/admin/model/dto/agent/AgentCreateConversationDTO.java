package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "创建Agent会话请求")
public class AgentCreateConversationDTO {

    @Schema(description = "会话标题")
    private String title;

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "默认模型")
    private String model;
}
