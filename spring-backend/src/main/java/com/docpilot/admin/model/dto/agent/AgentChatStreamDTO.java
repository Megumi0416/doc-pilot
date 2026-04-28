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

    @NotBlank
    @Schema(description = "Hermes API基础地址")
    private String baseUrl;

    @Schema(description = "Hermes API Key，不会落库")
    private String apiKey;

    @NotBlank
    @Schema(description = "模型名称")
    private String model;
}
