package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "Agent Dashboard Gateway重启请求")
public class AgentDashboardGatewayRestartDTO {

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;
}
