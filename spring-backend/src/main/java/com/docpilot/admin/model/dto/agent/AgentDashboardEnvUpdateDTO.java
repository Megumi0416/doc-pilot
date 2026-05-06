package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "Agent Dashboard环境变量更新请求")
public class AgentDashboardEnvUpdateDTO {

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @NotBlank
    @Schema(description = "环境变量Key")
    private String key;

    @NotBlank
    @Schema(description = "环境变量值")
    private String value;
}
