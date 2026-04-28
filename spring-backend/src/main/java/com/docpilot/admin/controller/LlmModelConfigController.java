package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.llm.LlmModelConfigQueryDTO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigDetailVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigVO;
import com.docpilot.admin.service.LlmModelConfigService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/llm")
@RequiredArgsConstructor
@Tag(name = "llm-model-config", description = "大模型配置管理接口")
public class LlmModelConfigController {

    private final LlmModelConfigService llmModelConfigService;

    @GetMapping("/models")
    @Operation(operationId = "listLlmModelConfigs", summary = "获取模型配置列表")
    public R<List<LlmModelConfigVO>> listModelConfigs(
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "provider", required = false) String provider,
        @RequestParam(value = "protocolType", required = false) String protocolType,
        @RequestParam(value = "enabled", required = false) Boolean enabled
    ) {
        LlmModelConfigQueryDTO dto = new LlmModelConfigQueryDTO();
        dto.setKeyword(keyword);
        dto.setProvider(provider);
        dto.setProtocolType(protocolType);
        dto.setEnabled(enabled);
        return R.ok(llmModelConfigService.listModelConfigs(dto));
    }

    @GetMapping("/model/detail")
    @Operation(operationId = "getLlmModelConfigDetail", summary = "获取模型配置详情")
    public R<LlmModelConfigDetailVO> getModelConfigDetail(@RequestParam("id") Long id) {
        return R.ok(llmModelConfigService.getModelConfigDetail(id));
    }
}
