package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Schema(description = "Agent Dashboard LLM配置")
public class AgentDashboardLlmConfigVO {

    @Schema(description = "Agent实例")
    private AgentInstanceVO instance;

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

    @Schema(description = "Dashboard模型信息JSON")
    private String modelInfoJson;

    @Schema(description = "Dashboard配置JSON")
    private String configJson;

    @Schema(description = "Dashboard配置Schema JSON")
    private String schemaJson;

    @Schema(description = "Dashboard环境变量")
    private List<AgentDashboardEnvVarVO> envVars;
}
