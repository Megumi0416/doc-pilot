package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "查询模型配置列表请求")
public class LlmModelConfigQueryDTO {

    @Schema(description = "关键词，匹配展示名称、模型名、提供商、Base URL")
    private String keyword;

    @Schema(description = "提供商标识")
    private String provider;

    @Schema(description = "协议类型")
    private String protocolType;

    @Schema(description = "是否启用")
    private Boolean enabled;
}
