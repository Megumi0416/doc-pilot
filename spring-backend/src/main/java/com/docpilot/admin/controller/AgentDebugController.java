package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.agent.AgentChatStreamDTO;
import com.docpilot.admin.model.dto.agent.AgentConnectionDTO;
import com.docpilot.admin.model.dto.agent.AgentCreateConversationDTO;
import com.docpilot.admin.model.dto.agent.AgentDeleteConversationDTO;
import com.docpilot.admin.model.vo.agent.AgentConnectionCheckVO;
import com.docpilot.admin.model.vo.agent.AgentConversationDetailVO;
import com.docpilot.admin.model.vo.agent.AgentConversationSummaryVO;
import com.docpilot.admin.model.vo.agent.AgentModelVO;
import com.docpilot.admin.service.AgentDebugService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.List;

@RestController
@RequestMapping("/api/admin/agent")
@RequiredArgsConstructor
@Tag(name = "agent-debug", description = "Agent调试台接口")
public class AgentDebugController {

    private final AgentDebugService agentDebugService;

    @GetMapping("/conversations")
    @Operation(operationId = "listAgentConversations", summary = "Agent会话列表")
    public R<List<AgentConversationSummaryVO>> listConversations(
        @RequestParam(value = "keyword", required = false) String keyword
    ) {
        return R.ok(agentDebugService.listConversations(keyword));
    }

    @GetMapping("/conversation/detail")
    @Operation(operationId = "getAgentConversationDetail", summary = "Agent会话详情")
    public R<AgentConversationDetailVO> getConversationDetail(@RequestParam("id") Long id) {
        return R.ok(agentDebugService.getConversationDetail(id));
    }

    @PostMapping("/conversation/create")
    @Operation(operationId = "createAgentConversation", summary = "创建Agent会话")
    public R<AgentConversationSummaryVO> createConversation(
        @RequestBody(required = false) @Valid AgentCreateConversationDTO dto
    ) {
        return R.ok(agentDebugService.createConversation(dto));
    }

    @PostMapping("/conversation/delete")
    @Operation(operationId = "deleteAgentConversation", summary = "删除Agent会话")
    public R<Void> deleteConversation(@RequestBody @Valid AgentDeleteConversationDTO dto) {
        agentDebugService.deleteConversation(dto);
        return R.ok();
    }

    @PostMapping("/connection/check")
    @Operation(operationId = "checkAgentConnection", summary = "检测Agent连接")
    public R<AgentConnectionCheckVO> checkConnection(@RequestBody @Valid AgentConnectionDTO dto) {
        return R.ok(agentDebugService.checkConnection(dto));
    }

    @PostMapping("/connection/models")
    @Operation(operationId = "listAgentModels", summary = "Agent模型列表")
    public R<List<AgentModelVO>> listModels(@RequestBody @Valid AgentConnectionDTO dto) {
        return R.ok(agentDebugService.listModels(dto));
    }

    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(operationId = "streamAgentChat", summary = "Agent流式对话")
    public ResponseEntity<StreamingResponseBody> streamChat(@RequestBody @Valid AgentChatStreamDTO dto) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noCache())
            .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_EVENT_STREAM_VALUE + ";charset=UTF-8")
            .header("X-Accel-Buffering", "no")
            .body(agentDebugService.streamChat(dto));
    }
}
