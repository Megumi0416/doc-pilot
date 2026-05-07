package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Schema(description = "Agent响应Token用量")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_response_usage")
public class AgentResponseUsage extends BaseEntity {

    @Schema(description = "会话ID")
    private Long conversationId;

    @Schema(description = "本轮用户消息ID")
    private Long requestMessageId;

    @Schema(description = "本轮助手消息ID")
    private Long assistantMessageId;

    @Schema(description = "归属类型")
    private String ownerType;

    @Schema(description = "归属主体ID")
    private Long ownerId;

    @Schema(description = "场景")
    private String scene;

    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "Agent实例名称快照")
    private String agentInstanceNameSnapshot;

    @Schema(description = "模型")
    private String model;

    @Schema(description = "模型展示名快照（取自Agent实例的model_name）")
    private String modelNameSnapshot;

    @Schema(description = "API模式")
    private String apiMode;

    @Schema(description = "Hermes响应ID")
    private String responseId;

    @Schema(description = "上一轮Hermes响应ID")
    private String previousResponseId;

    @Schema(description = "响应状态")
    private String responseStatus;

    @Schema(description = "本次输入Token")
    private Long inputTokens;

    @Schema(description = "本次输出Token")
    private Long outputTokens;

    @Schema(description = "本次总Token")
    private Long totalTokens;

    @Schema(description = "本次缓存读取Token")
    private Long cacheReadTokens;

    @Schema(description = "本次缓存写入Token")
    private Long cacheWriteTokens;

    @Schema(description = "本次推理Token")
    private Long reasoningTokens;

    @Schema(description = "会话累计输入Token")
    private Long conversationInputTokens;

    @Schema(description = "会话累计输出Token")
    private Long conversationOutputTokens;

    @Schema(description = "会话累计总Token")
    private Long conversationTotalTokens;

    @Schema(description = "会话累计缓存读取Token")
    private Long conversationCacheReadTokens;

    @Schema(description = "会话累计缓存写入Token")
    private Long conversationCacheWriteTokens;

    @Schema(description = "会话累计推理Token")
    private Long conversationReasoningTokens;

    @Schema(description = "Dashboard live session ID")
    private String liveSessionId;

    @Schema(description = "逻辑会话根Session ID")
    private String logicalRootSessionId;

    @Schema(description = "逻辑会话当前Session ID")
    private String logicalTipSessionId;

    @Schema(description = "压缩次数")
    private Integer compressionCount;

    @Schema(description = "上下文窗口长度")
    private Long contextLength;

    @Schema(description = "上下文占用比例")
    private BigDecimal contextUsagePercent;

    @Schema(description = "用量来源")
    private String usageSource;

    @Schema(description = "用量状态")
    private String usageStatus;

    @Schema(description = "Responses原始usage JSON")
    private String rawStreamResponseUsageJson;

    @Schema(description = "计费用量JSON")
    private String billingUsageJson;

    @Schema(description = "Dashboard报告JSON")
    private String dashboardReportJson;

    @Schema(description = "计费状态")
    private String billingStatus;

    @Schema(description = "计费时间")
    private LocalDateTime billedAt;

    @Schema(description = "本次输入Token积分")
    private BigDecimal inputCredits;

    @Schema(description = "本次输出Token积分")
    private BigDecimal outputCredits;

    @Schema(description = "本次缓存读取Token积分")
    private BigDecimal cacheReadCredits;

    @Schema(description = "本次缓存写入Token积分")
    private BigDecimal cacheWriteCredits;

    @Schema(description = "本次总积分")
    private BigDecimal totalCredits;

    @Schema(description = "本次输入Token每千积分费率快照")
    @TableField("input_rate_per_1k_tokens")
    private BigDecimal inputRatePer1kTokens;

    @Schema(description = "本次输出Token每千积分费率快照")
    @TableField("output_rate_per_1k_tokens")
    private BigDecimal outputRatePer1kTokens;

    @Schema(description = "本次缓存读取Token每千积分费率快照")
    @TableField("cache_read_rate_per_1k_tokens")
    private BigDecimal cacheReadRatePer1kTokens;

    @Schema(description = "本次缓存写入Token每千积分费率快照")
    @TableField("cache_write_rate_per_1k_tokens")
    private BigDecimal cacheWriteRatePer1kTokens;
}
