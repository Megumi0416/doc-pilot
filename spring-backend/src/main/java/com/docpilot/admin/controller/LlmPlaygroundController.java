package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.llm.LlmPlaygroundStreamDTO;
import com.docpilot.admin.service.LlmPlaygroundService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/admin/llm/playground")
@RequiredArgsConstructor
@Tag(name = "llm-playground", description = "大模型 Playground 接口")
public class LlmPlaygroundController {

    private final LlmPlaygroundService llmPlaygroundService;

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(operationId = "streamLlmPlaygroundChat", summary = "模型 Playground 流式对话")
    public ResponseEntity<StreamingResponseBody> streamChat(@RequestBody @Valid LlmPlaygroundStreamDTO dto) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noCache())
            .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_EVENT_STREAM_VALUE + ";charset=UTF-8")
            .header("X-Accel-Buffering", "no")
            .body(llmPlaygroundService.streamChat(dto));
    }
}
