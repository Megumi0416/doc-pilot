package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "删除模型配置请求")
public class LlmModelConfigDeleteDTO {

    @NotNull
    @Schema(description = "配置ID")
    private Long id;
}
