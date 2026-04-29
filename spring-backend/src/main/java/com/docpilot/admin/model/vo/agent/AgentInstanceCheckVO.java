package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "Agent实例健康检测结果")
public class AgentInstanceCheckVO {

    @Schema(description = "实例ID")
    private Long id;

    @Schema(description = "实例名称")
    private String name;

    @Schema(description = "实例编码")
    private String code;

    @Schema(description = "Hermes API基础地址")
    private String baseUrl;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "健康状态")
    private String healthStatus;

    @Schema(description = "检测信息")
    private String message;

    @Schema(description = "Dashboard检测信息")
    private String dashboardMessage;

    @Schema(description = "检测时间")
    private LocalDateTime checkedAt;

    @Schema(description = "延迟（毫秒）")
    private Long latencyMs;
}
