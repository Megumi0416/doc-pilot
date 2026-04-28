package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Agent模型")
public class AgentModelVO {

    @Schema(description = "模型ID")
    private String id;

    @Schema(description = "模型展示名称")
    private String label;
}
