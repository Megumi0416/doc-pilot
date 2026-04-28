package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "更新模型配置启用状态请求")
public class LlmModelConfigUpdateEnabledDTO {

    @NotNull
    @Schema(description = "配置ID")
    private Long id;

    @NotNull
    @Schema(description = "是否启用")
    private Boolean enabled;
}
