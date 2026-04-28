package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.llm.LlmModelConfigCreateDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConnectionDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigDeleteDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigQueryDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigUpdateDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigUpdateEnabledDTO;
import com.docpilot.admin.model.vo.llm.LlmConnectionCheckVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigDetailVO;
import com.docpilot.admin.model.vo.llm.LlmModelOptionVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigVO;
import com.docpilot.admin.service.LlmModelConfigService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

    @PostMapping("/model/create")
    @Operation(operationId = "createLlmModelConfig", summary = "创建模型配置")
    public R<LlmModelConfigDetailVO> createModelConfig(@RequestBody @Valid LlmModelConfigCreateDTO dto) {
        return R.ok(llmModelConfigService.createModelConfig(dto));
    }

    @PostMapping("/model/update")
    @Operation(operationId = "updateLlmModelConfig", summary = "更新模型配置")
    public R<LlmModelConfigDetailVO> updateModelConfig(@RequestBody @Valid LlmModelConfigUpdateDTO dto) {
        return R.ok(llmModelConfigService.updateModelConfig(dto));
    }

    @PostMapping("/model/update-enabled")
    @Operation(operationId = "updateLlmModelConfigEnabled", summary = "更新模型配置启用状态")
    public R<Void> updateModelConfigEnabled(@RequestBody @Valid LlmModelConfigUpdateEnabledDTO dto) {
        llmModelConfigService.updateModelConfigEnabled(dto);
        return R.ok();
    }

    @PostMapping("/model/delete")
    @Operation(operationId = "deleteLlmModelConfig", summary = "删除模型配置")
    public R<Void> deleteModelConfig(@RequestBody @Valid LlmModelConfigDeleteDTO dto) {
        llmModelConfigService.deleteModelConfig(dto);
        return R.ok();
    }

    @PostMapping("/model/discover")
    @Operation(operationId = "discoverLlmModels", summary = "获取模型列表")
    public R<List<LlmModelOptionVO>> discoverModels(@RequestBody @Valid LlmModelConnectionDTO dto) {
        return R.ok(llmModelConfigService.discoverModels(dto));
    }

    @PostMapping("/model/check")
    @Operation(operationId = "checkLlmModelConnection", summary = "检测模型连接")
    public R<LlmConnectionCheckVO> checkConnection(@RequestBody @Valid LlmModelConnectionDTO dto) {
        return R.ok(llmModelConfigService.checkConnection(dto));
    }
}
