package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "Agent Dashboard LLM配置更新请求")
public class AgentDashboardLlmConfigUpdateDTO {

    @NotNull
    @Schema(description = "Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "模型名称")
    private String modelName;

    @Schema(description = "模型Provider")
    private String modelProvider;

    @Schema(description = "模型Provider Base URL")
    private String modelBaseUrl;

    @Schema(description = "模型API模式")
    private String modelApiMode;

    @Schema(description = "模型上下文窗口长度")
    private Long modelContextLength;

    @Schema(description = "模型扩展配置JSON")
    private String modelConfigJson;

    @Schema(description = "系统提示词")
    private String systemPrompt;

    @Schema(description = "输入Token每千积分费率")
    private BigDecimal inputCreditPer1kTokens;

    @Schema(description = "输出Token每千积分费率")
    private BigDecimal outputCreditPer1kTokens;

    @Schema(description = "缓存读取Token每千积分费率")
    private BigDecimal cacheReadCreditPer1kTokens;

    @Schema(description = "缓存写入Token每千积分费率")
    private BigDecimal cacheWriteCreditPer1kTokens;

    @Schema(description = "是否同步到Dashboard配置")
    private Boolean applyToDashboard;
}
