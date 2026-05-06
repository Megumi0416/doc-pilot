package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Agent Dashboard环境变量")
public class AgentDashboardEnvVarVO {

    @Schema(description = "变量名")
    private String key;

    @Schema(description = "是否已设置")
    private Boolean isSet;

    @Schema(description = "脱敏值")
    private String redactedValue;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "获取地址")
    private String url;

    @Schema(description = "分类")
    private String category;

    @Schema(description = "是否密码")
    private Boolean isPassword;

    @Schema(description = "是否高级项")
    private Boolean advanced;
}
