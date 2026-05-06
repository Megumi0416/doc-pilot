package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "Agent Dashboard Skill开关请求")
public class AgentDashboardSkillToggleDTO {

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @NotBlank
    @Schema(description = "Skill名称")
    private String name;

    @NotNull
    @Schema(description = "是否启用")
    private Boolean enabled;
}
