package com.docpilot.web.model.vo.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Schema(description = "Web端会话摘要")
public class WebConversationSummaryVO {

    @Schema(description = "会话ID")
    private Long id;

    @Schema(description = "会话标题")
    private String title;

    @Schema(description = "最近使用模型")
    private String model;

    @Schema(description = "API模式")
    private String apiMode;

    @Schema(description = "最近Hermes响应ID")
    private String latestResponseId;

    @Schema(description = "累计输入Token")
    private Long totalInputTokens;

    @Schema(description = "累计输出Token")
    private Long totalOutputTokens;

    @Schema(description = "累计总Token")
    private Long totalTokens;

    @Schema(description = "累计积分用量")
    private WebCreditUsageVO totalCreditUsage;

    @Schema(description = "累计积分消耗")
    private BigDecimal totalCredits;

    @Schema(description = "消息数量")
    private Integer messageCount;

    @Schema(description = "最后消息时间")
    private LocalDateTime lastMessageAt;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
