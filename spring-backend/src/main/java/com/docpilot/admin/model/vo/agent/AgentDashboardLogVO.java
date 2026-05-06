package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "Agent Dashboard日志")
public class AgentDashboardLogVO {

    @Schema(description = "日志文件")
    private String file;

    @Schema(description = "日志行")
    private List<String> lines;

    @Schema(description = "原始JSON")
    private String rawJson;
}
