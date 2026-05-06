package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "Agent Dashboard状态")
public class AgentDashboardStatusVO {

    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "Agent实例名称")
    private String agentName;

    @Schema(description = "Dashboard地址")
    private String dashboardBaseUrl;

    @Schema(description = "检测时间")
    private LocalDateTime checkedAt;

    @Schema(description = "检测延迟毫秒")
    private Long latencyMs;

    @Schema(description = "Hermes版本")
    private String version;

    @Schema(description = "Hermes Home")
    private String hermesHome;

    @Schema(description = "配置文件路径")
    private String configPath;

    @Schema(description = "Gateway是否运行")
    private Boolean gatewayRunning;

    @Schema(description = "Gateway状态")
    private String gatewayState;

    @Schema(description = "Gateway健康检查地址")
    private String gatewayHealthUrl;

    @Schema(description = "Gateway退出原因")
    private String gatewayExitReason;

    @Schema(description = "Gateway更新时间")
    private String gatewayUpdatedAt;

    @Schema(description = "活跃会话数")
    private Long activeSessions;

    @Schema(description = "原始JSON")
    private String rawJson;
}
