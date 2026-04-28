package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "删除Agent会话请求")
public class AgentDeleteConversationDTO {

    @NotNull
    @Schema(description = "会话ID")
    private Long id;
}
