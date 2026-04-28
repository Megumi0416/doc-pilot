package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "删除Agent实例请求")
public class AgentInstanceDeleteDTO {

    @NotNull
    @Schema(description = "实例ID")
    private Long id;
}
