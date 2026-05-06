package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "Agent Dashboard后台动作状态")
public class AgentDashboardActionStatusVO {

    @Schema(description = "动作名称")
    private String name;

    @Schema(description = "是否运行中")
    private Boolean running;

    @Schema(description = "退出码")
    private Integer exitCode;

    @Schema(description = "进程ID")
    private Long pid;

    @Schema(description = "日志行")
    private List<String> lines;

    @Schema(description = "原始JSON")
    private String rawJson;
}
