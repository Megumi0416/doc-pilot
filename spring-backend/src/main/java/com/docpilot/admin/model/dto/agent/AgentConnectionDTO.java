package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "Agent连接配置")
public class AgentConnectionDTO {

    @NotBlank
    @Schema(description = "Hermes API基础地址", example = "http://127.0.0.1:7891")
    private String baseUrl;

    @Schema(description = "Hermes API Key，不会落库")
    private String apiKey;
}
