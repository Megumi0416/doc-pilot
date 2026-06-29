package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Schema(description = "Agent会话详情")
public class AgentConversationDetailVO {

    @Schema(description = "会话ID")
    private Long id;

    @Schema(description = "会话标题")
    private String title;

    @Schema(description = "最近使用模型")
    private String model;

    @Schema(description = "最近使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "最近使用的Agent实例名称")
    private String agentInstanceName;

    @Schema(description = "API模式")
    private String apiMode;

    @Schema(description = "会话实际工作路径（服务器文件系统绝对路径）")
    private String workspacePath;

    @Schema(description = "会话创建时渲染后的系统提示词快照")
    private String systemPromptSnapshot;

    @Schema(description = "最近Hermes响应ID")
    private String latestResponseId;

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

    @Schema(description = "累计积分消耗")
    private AgentCreditUsageVO totalCreditUsage;

    @Schema(description = "消息数量")
    private Integer messageCount;

    @Schema(description = "最后消息时间")
    private LocalDateTime lastMessageAt;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @Schema(description = "更新时间")
    private LocalDateTime updateTime;

    @Schema(description = "消息列表")
    private List<AgentMessageVO> messages;
}
