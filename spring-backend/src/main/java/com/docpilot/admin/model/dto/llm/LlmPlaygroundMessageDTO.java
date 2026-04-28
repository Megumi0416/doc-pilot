package com.docpilot.admin.model.dto.llm;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "Playground 消息")
public class LlmPlaygroundMessageDTO {

    @NotBlank
    @Schema(description = "消息角色", example = "user")
    private String role;

    @NotBlank
    @Schema(description = "消息内容")
    private String content;
}
