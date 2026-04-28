package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Agent实例概览统计")
public class AgentInstanceOverviewVO {

    @Schema(description = "实例总数")
    private Long totalCount;

    @Schema(description = "健康实例数")
    private Long healthyCount;

    @Schema(description = "异常实例数")
    private Long abnormalCount;

    @Schema(description = "今日会话数")
    private Long todayConversationCount;

    @Schema(description = "今日消息数")
    private Long todayMessageCount;

    @Schema(description = "平均延迟（毫秒）")
    private Long averageLatencyMs;
}
