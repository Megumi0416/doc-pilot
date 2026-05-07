package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Schema(description = "Agent调试用量概览")
@Data
public class AgentUsageOverviewVO {

    @Schema(description = "对话数量")
    private Long conversationCount;

    @Schema(description = "消息数量")
    private Long messageCount;

    @Schema(description = "输入Token总量")
    private Long totalInputTokens;

    @Schema(description = "输出Token总量")
    private Long totalOutputTokens;

    @Schema(description = "缓存读取Token总量")
    private Long totalCacheReadTokens;

    @Schema(description = "缓存写入Token总量")
    private Long totalCacheWriteTokens;

    @Schema(description = "推理Token总量")
    private Long totalReasoningTokens;

    @Schema(description = "Token总和")
    private Long totalTokens;

    @Schema(description = "积分消耗总和")
    private BigDecimal totalCredits;
}
