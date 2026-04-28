package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "更新Agent实例启用状态请求")
public class AgentInstanceUpdateEnabledDTO {

    @NotNull
    @Schema(description = "实例ID")
    private Long id;

    @NotNull
    @Schema(description = "是否启用")
    private Boolean enabled;
}
