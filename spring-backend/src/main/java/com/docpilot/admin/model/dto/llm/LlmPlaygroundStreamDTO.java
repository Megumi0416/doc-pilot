package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "模型 Playground 流式对话请求")
public class LlmPlaygroundStreamDTO {

    @NotNull
    @Schema(description = "模型配置ID")
    private Long modelConfigId;

    @Schema(description = "System Prompt")
    private String systemPrompt;

    @Schema(description = "温度参数")
    private Double temperature;

    @Valid
    @Schema(description = "当前会话消息列表")
    private List<LlmPlaygroundMessageDTO> messages;
}
