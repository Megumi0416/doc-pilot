package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

@Schema(description = "Agent消息")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_message")
public class AgentMessage extends BaseEntity {

    @Schema(description = "会话ID")
    private Long conversationId;

    @Schema(description = "消息角色")
    private String role;

    @Schema(description = "主文本内容")
    private String content;

    @Schema(description = "推理文本")
    private String reasoningContent;

    @Schema(description = "工具调用JSON")
    private String toolCallsJson;

    @Schema(description = "消息使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "消息发送时的Agent实例名称快照")
    private String agentInstanceNameSnapshot;

    @Schema(description = "消息使用模型")
    private String model;

    @Schema(description = "模型展示名快照（取自Agent实例的model_name）")
    private String modelNameSnapshot;

    @Schema(description = "API模式")
    private String apiMode;

    @Schema(description = "Hermes响应ID")
    private String responseId;

    @Schema(description = "上一轮Hermes响应ID")
    private String previousResponseId;

    @Schema(description = "Hermes响应状态")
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

    @Schema(description = "上下文窗口长度")
    private Long contextLength;

    @Schema(description = "上下文占用比例")
    private BigDecimal contextUsagePercent;

    @Schema(description = "用量状态")
    private String usageStatus;

    @Schema(description = "Responses原始usage JSON")
    private String rawStreamResponseUsageJson;

    @Schema(description = "Dashboard报告JSON")
    private String dashboardReportJson;

    @Schema(description = "错误信息")
    private String errorMessage;

    @Schema(description = "会话内消息顺序")
    private Integer messageOrder;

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
}
