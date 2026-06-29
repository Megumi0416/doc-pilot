package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Schema(description = "Agent会话")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_conversation")
public class AgentConversation extends BaseEntity {

    @Schema(description = "会话归属类型")
    private String ownerType;

    @Schema(description = "归属主体ID")
    private Long ownerId;

    @Schema(description = "会话场景")
    private String scene;

    @Schema(description = "会话标题")
    private String title;

    @Schema(description = "最近使用模型")
    private String model;

    @Schema(description = "最近使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "API模式")
    private String apiMode;

    @Schema(description = "会话实际工作路径（服务器文件系统绝对路径）")
    private String workspacePath;

    @Schema(description = "会话创建时渲染后的系统提示词快照")
    private String systemPromptSnapshot;

    @Schema(description = "最近Hermes响应ID")
    private String latestResponseId;

    @Schema(description = "逻辑会话根Session ID")
    private String logicalRootSessionId;

    @Schema(description = "逻辑会话当前Session ID")
    private String logicalTipSessionId;

    @Schema(description = "累计输入Token")
    private Long totalInputTokens;

    @Schema(description = "累计输出Token")
    private Long totalOutputTokens;

    @Schema(description = "累计总Token")
    private Long totalTokens;

    @Schema(description = "累计缓存读取Token")
    private Long totalCacheReadTokens;

    @Schema(description = "累计缓存写入Token")
    private Long totalCacheWriteTokens;

    @Schema(description = "累计推理Token")
    private Long totalReasoningTokens;

    @Schema(description = "消息数量")
    private Integer messageCount;

    @Schema(description = "最后消息时间")
    private LocalDateTime lastMessageAt;

    @Schema(description = "累计积分消耗")
    private BigDecimal totalCredits;
}
