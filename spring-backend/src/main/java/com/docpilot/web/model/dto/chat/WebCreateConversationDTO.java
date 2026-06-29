package com.docpilot.web.model.dto.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Web端创建会话请求")
public class WebCreateConversationDTO {

    @Schema(description = "会话标题")
    private String title;
}
