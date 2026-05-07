package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Schema(description = "Agent调试用量按模型聚合")
@Data
public class AgentUsageByModelVO {

    @Schema(description = "模型名称")
    private String model;

    @Schema(description = "消息数")
    private Long messageCount;

    @Schema(description = "输入Token")
    private Long totalInputTokens;

    @Schema(description = "输出Token")
    private Long totalOutputTokens;

    @Schema(description = "Token总和")
    private Long totalTokens;

    @Schema(description = "积分消耗")
    private BigDecimal totalCredits;
}
