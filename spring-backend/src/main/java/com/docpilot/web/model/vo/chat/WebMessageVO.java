package com.docpilot.web.model.vo.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Schema(description = "Web端会话消息")
public class WebMessageVO {

    @Schema(description = "消息ID")
    private Long id;

    @Schema(description = "角色")
    private String role;

    @Schema(description = "主文本内容")
    private String content;

    @Schema(description = "推理文本")
    private String reasoningContent;

    @Schema(description = "工具调用")
    private List<WebToolCallVO> toolCalls;

    @Schema(description = "文件下载块")
    private List<WebMessageFileVO> files;

    @Schema(description = "模型")
    private String model;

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

    @Schema(description = "上下文窗口长度")
    private Long contextLength;

    @Schema(description = "上下文占用比例")
    private BigDecimal contextUsagePercent;

    @Schema(description = "用量状态")
    private String usageStatus;

    @Schema(description = "本轮积分用量")
    private WebCreditUsageVO turnCreditUsage;

    @Schema(description = "会话累计积分用量")
    private WebCreditUsageVO conversationCreditUsage;

    @Schema(description = "积分用量状态")
    private String creditUsageStatus;

    @Schema(description = "错误信息")
    private String errorMessage;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
