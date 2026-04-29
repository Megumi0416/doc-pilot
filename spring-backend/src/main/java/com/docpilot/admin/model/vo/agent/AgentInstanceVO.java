package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "Agent实例信息")
public class AgentInstanceVO {

    @Schema(description = "实例ID")
    private Long id;

    @Schema(description = "实例名称")
    private String name;

    @Schema(description = "实例编码")
    private String code;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "Hermes API基础地址")
    private String baseUrl;

    @Schema(description = "API Key脱敏展示值")
    private String apiKeyMask;

    @Schema(description = "默认模型")
    private String defaultModel;

    @Schema(description = "Hermes Dashboard API基础地址")
    private String dashboardBaseUrl;

    @Schema(description = "Dashboard API Key脱敏展示值")
    private String dashboardApiKeyMask;

    @Schema(description = "最近Dashboard检测时间")
    private LocalDateTime lastDashboardCheckedAt;

    @Schema(description = "最近Dashboard检测延迟（毫秒）")
    private Long lastDashboardLatencyMs;

    @Schema(description = "最近Dashboard检测信息")
    private String lastDashboardMessage;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "健康状态")
    private String healthStatus;

    @Schema(description = "最近健康检测时间")
    private LocalDateTime lastHealthCheckedAt;

    @Schema(description = "最近健康检测延迟（毫秒）")
    private Long lastHealthLatencyMs;

    @Schema(description = "最近健康检测信息")
    private String lastHealthMessage;

    @Schema(description = "排序值")
    private Integer sortOrder;

    @Schema(description = "今日会话数")
    private Long todayConversationCount;

    @Schema(description = "今日消息数")
    private Long todayMessageCount;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @Schema(description = "更新时间")
    private LocalDateTime updateTime;
}
