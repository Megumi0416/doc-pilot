package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Schema(description = "Agent调试用量按实例聚合")
@Data
public class AgentUsageByInstanceVO {

    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "Agent实例名称")
    private String agentInstanceName;

    @Schema(description = "消息数")
    private Long messageCount;

    @Schema(description = "Token总和")
    private Long totalTokens;

    @Schema(description = "积分消耗")
    private BigDecimal totalCredits;
}
