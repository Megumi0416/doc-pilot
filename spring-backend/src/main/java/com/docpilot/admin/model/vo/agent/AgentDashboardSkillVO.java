package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Agent Dashboard Skill")
public class AgentDashboardSkillVO {

    @Schema(description = "Skill名称")
    private String name;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "来源")
    private String source;

    @Schema(description = "路径")
    private String path;

    @Schema(description = "是否启用")
    private Boolean enabled;
}
