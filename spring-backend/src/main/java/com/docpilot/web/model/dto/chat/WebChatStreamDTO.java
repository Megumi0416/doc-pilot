package com.docpilot.web.model.dto.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Web端流式聊天请求")
public class WebChatStreamDTO {

    @Schema(description = "会话ID")
    private String conversationId;

    @Schema(description = "用户消息内容")
    private String message;

    @Schema(description = "模型名称（留空使用实例默认模型）")
    private String model;
}
