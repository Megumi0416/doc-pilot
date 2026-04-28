package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "模型连接配置")
public class LlmModelConnectionDTO {

    @NotBlank
    @Schema(description = "API基础地址", example = "https://api.openai.com")
    private String baseUrl;

    @Schema(description = "模型 API Key，不会落库")
    private String apiKey;

    @NotBlank
    @Schema(description = "协议类型", example = "CHAT_COMPLETIONS")
    private String protocolType;
}
