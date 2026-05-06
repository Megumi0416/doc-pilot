package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "Agent流式对话请求")
public class AgentChatStreamDTO {

    @NotNull
    @Schema(description = "会话ID")
    private Long conversationId;

    @NotBlank
    @Schema(description = "用户消息")
    private String message;

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "模型名称，为空时回退到实例默认模型")
    private String model;

    @Schema(description = "临时系统提示词，为空时回退到实例默认系统提示词")
    private String temporarySystemPrompt;
}
