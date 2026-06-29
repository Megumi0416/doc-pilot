package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.dto.chat.WebCreateConversationDTO;
import com.docpilot.web.model.vo.chat.WebConversationDetailVO;
import com.docpilot.web.model.vo.chat.WebConversationSummaryVO;
import com.docpilot.web.service.WebChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/agent")
@RequiredArgsConstructor
@Tag(name = "web-conversations", description = "Web端会话管理接口")
public class WebConversationController {

    private final WebChatService webChatService;

    @GetMapping("/conversations")
    @Operation(operationId = "listWebConversations", summary = "获取当前用户会话列表")
    public R<List<WebConversationSummaryVO>> listConversations() {
        return R.ok(webChatService.listConversations());
    }

    @PostMapping("/conversation/create")
    @Operation(operationId = "createWebConversation", summary = "创建新会话")
    public R<WebConversationSummaryVO> createConversation(@RequestBody WebCreateConversationDTO dto) {
        return R.ok(webChatService.createConversation(dto.getTitle()));
    }

    @GetMapping("/conversation/detail")
    @Operation(operationId = "getWebConversationDetail", summary = "获取会话详情（含消息列表）")
    public R<WebConversationDetailVO> getConversationDetail(@RequestParam("conversationId") String conversationId) {
        return R.ok(webChatService.getConversationDetail(conversationId));
    }

    @PostMapping("/conversation/delete")
    @Operation(operationId = "deleteWebConversation", summary = "删除会话")
    public R<Void> deleteConversation(@RequestParam("conversationId") String conversationId) {
        webChatService.deleteConversation(conversationId);
        return R.ok();
    }
}
