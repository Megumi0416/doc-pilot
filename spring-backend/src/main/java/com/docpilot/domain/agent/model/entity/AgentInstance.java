package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Schema(description = "Agent实例")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_instance")
public class AgentInstance extends BaseEntity {

    @Schema(description = "实例名称")
    private String name;

    @Schema(description = "实例编码")
    private String code;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "Hermes API基础地址")
    private String baseUrl;

    @Schema(description = "加密后的API Key")
    private String apiKeyCipher;

    @Schema(description = "API Key脱敏展示值")
    private String apiKeyMask;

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
    @TableField("input_credit_per_1k_tokens")
    private BigDecimal inputCreditPer1kTokens;

    @Schema(description = "输出Token每千积分费率")
    @TableField("output_credit_per_1k_tokens")
    private BigDecimal outputCreditPer1kTokens;

    @Schema(description = "缓存读取Token每千积分费率")
    @TableField("cache_read_credit_per_1k_tokens")
    private BigDecimal cacheReadCreditPer1kTokens;

    @Schema(description = "缓存写入Token每千积分费率")
    @TableField("cache_write_credit_per_1k_tokens")
    private BigDecimal cacheWriteCreditPer1kTokens;

    @Schema(description = "系统提示词")
    private String systemPrompt;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "健康状态")
    private String healthStatus;

    @Schema(description = "最近健康检测时间")
    private LocalDateTime lastHealthCheckedAt;

    @Schema(description = "最近健康检测延迟（毫秒）")
    private Long lastHealthLatencyMs;

    @Schema(description = "最近健康检测信息")
    private String lastHealthMessage;

    @Schema(description = "最近一次拉取的模型列表JSON")
    private String lastModelsJson;

    @Schema(description = "Hermes Dashboard API基础地址")
    private String dashboardBaseUrl;

    @Schema(description = "加密后的Dashboard API Key")
    private String dashboardApiKeyCipher;

    @Schema(description = "Dashboard API Key脱敏展示值")
    private String dashboardApiKeyMask;

    @Schema(description = "最近Dashboard检测时间")
    private LocalDateTime lastDashboardCheckedAt;

    @Schema(description = "最近Dashboard检测延迟（毫秒）")
    private Long lastDashboardLatencyMs;

    @Schema(description = "最近Dashboard检测信息")
    private String lastDashboardMessage;

    @Schema(description = "排序值")
    private Integer sortOrder;
}
