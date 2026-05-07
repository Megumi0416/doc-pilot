package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Schema(description = "Agent调试用量明细")
@Data
public class AgentUsageDetailVO {

    @Schema(description = "明细ID")
    private Long id;

    @Schema(description = "会话ID")
    private Long conversationId;

    @Schema(description = "归属类型")
    private String ownerType;

    @Schema(description = "归属主体ID")
    private Long ownerId;

    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "Agent实例名称快照")
    private String agentInstanceNameSnapshot;

    @Schema(description = "模型")
    private String model;

    @Schema(description = "输入Token")
    private Long inputTokens;

    @Schema(description = "输出Token")
    private Long outputTokens;

    @Schema(description = "缓存读取Token")
    private Long cacheReadTokens;

    @Schema(description = "缓存写入Token")
    private Long cacheWriteTokens;

    @Schema(description = "Token总和")
    private Long totalTokens;

    @Schema(description = "输入积分")
    private BigDecimal inputCredits;

    @Schema(description = "输出积分")
    private BigDecimal outputCredits;

    @Schema(description = "缓存读取积分")
    private BigDecimal cacheReadCredits;

    @Schema(description = "缓存写入积分")
    private BigDecimal cacheWriteCredits;

    @Schema(description = "总积分")
    private BigDecimal totalCredits;

    @Schema(description = "用量状态")
    private String usageStatus;

    @Schema(description = "计费状态")
    private String billingStatus;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
