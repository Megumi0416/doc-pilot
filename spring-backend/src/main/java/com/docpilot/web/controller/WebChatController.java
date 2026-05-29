package com.docpilot.web.controller;

import com.docpilot.web.model.dto.chat.WebChatStreamDTO;
import com.docpilot.web.service.WebChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
@Tag(name = "web-chat", description = "Web端流式聊天接口")
public class WebChatController {

    private final WebChatService webChatService;

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(operationId = "streamWebChat", summary = "流式聊天（SSE）")
    public StreamingResponseBody streamChat(@RequestBody @Valid WebChatStreamDTO dto) {
        return webChatService.streamChat(dto.getConversationId(), dto.getMessage(), dto.getModel());
    }
}
