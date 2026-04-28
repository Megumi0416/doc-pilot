package com.docpilot.admin.model.vo.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "模型选项")
public class LlmModelOptionVO {

    @Schema(description = "模型ID")
    private String id;

    @Schema(description = "模型展示名称")
    private String label;
}
