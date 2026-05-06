package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "更新Agent实例请求")
public class AgentInstanceUpdateDTO {

    @NotNull
    @Schema(description = "实例ID")
    private Long id;

    @NotBlank
    @Schema(description = "实例名称")
    private String name;

    @NotBlank
    @Schema(description = "实例编码")
    private String code;

    @Schema(description = "描述")
    private String description;

    @NotBlank
    @Schema(description = "Hermes API基础地址")
    private String baseUrl;

    @Schema(description = "Hermes API Key，留空表示不修改")
    private String apiKey;

    @Schema(description = "Hermes Dashboard API基础地址")
    private String dashboardBaseUrl;

    @Schema(description = "Hermes Dashboard API Key，留空表示不修改")
    private String dashboardApiKey;

    @Schema(description = "默认模型")
    private String defaultModel;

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

    @Schema(description = "输入Token每千积分费率")
    private BigDecimal inputCreditPer1kTokens;

    @Schema(description = "输出Token每千积分费率")
    private BigDecimal outputCreditPer1kTokens;

    @Schema(description = "缓存读取Token每千积分费率")
    private BigDecimal cacheReadCreditPer1kTokens;

    @Schema(description = "缓存写入Token每千积分费率")
    private BigDecimal cacheWriteCreditPer1kTokens;

    @Schema(description = "系统提示词")
    private String systemPrompt;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "排序值")
    private Integer sortOrder;
}
