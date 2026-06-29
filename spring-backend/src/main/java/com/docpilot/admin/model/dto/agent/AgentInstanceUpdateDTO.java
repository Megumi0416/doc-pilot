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

    @Schema(description = "默认父工作路径（服务器文件系统绝对路径），留空表示不修改")
    private String workspacePath;

    @Schema(description = "系统提示词模板，支持在会话运行时填充占位符")
    private String systemPrompt;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "是否允许前台用户工作台使用")
    private Boolean webEnabled;

    @Schema(description = "是否作为前台用户工作台默认Agent实例")
    private Boolean webDefault;

    @Schema(description = "输入Token每千积分费率")
    private BigDecimal inputCreditPer1kTokens;

    @Schema(description = "输出Token每千积分费率")
    private BigDecimal outputCreditPer1kTokens;

    @Schema(description = "缓存读取Token每千积分费率")
    private BigDecimal cacheReadCreditPer1kTokens;

    @Schema(description = "缓存写入Token每千积分费率")
    private BigDecimal cacheWriteCreditPer1kTokens;

    @Schema(description = "排序值")
    private Integer sortOrder;
}
