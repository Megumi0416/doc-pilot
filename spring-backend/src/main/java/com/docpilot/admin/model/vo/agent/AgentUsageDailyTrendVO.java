package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Schema(description = "Agent调试用量每日趋势")
@Data
public class AgentUsageDailyTrendVO {

    @Schema(description = "日期")
    private LocalDate date;

    @Schema(description = "当日消息数")
    private Long messageCount;

    @Schema(description = "当日Token总量")
    private Long totalTokens;

    @Schema(description = "当日积分消耗")
    private BigDecimal totalCredits;
}
