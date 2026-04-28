package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "更新模型配置请求")
public class LlmModelConfigUpdateDTO {

    @NotNull
    @Schema(description = "配置ID")
    private Long id;

    @NotBlank
    @Schema(description = "提供商标识")
    private String provider;

    @NotBlank
    @Schema(description = "展示名称")
    private String displayName;

    @NotBlank
    @Schema(description = "实际模型名称")
    private String modelName;

    @NotBlank
    @Schema(description = "API基础地址")
    private String baseUrl;

    @Schema(description = "模型 API Key，留空表示不修改")
    private String apiKey;

    @NotBlank
    @Schema(description = "协议类型")
    private String protocolType;

    @Schema(description = "备注")
    private String remark;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "排序值")
    private Integer sortOrder;

    @Schema(description = "每1k输入token消耗积分")
    private Long inputPointsPer1kToken;

    @Schema(description = "每1k输出token消耗积分")
    private Long outputPointsPer1kToken;
}
