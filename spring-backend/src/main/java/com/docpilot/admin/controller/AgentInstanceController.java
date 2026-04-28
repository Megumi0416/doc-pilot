package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.agent.AgentInstanceBatchCheckDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceCheckDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceCreateDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceDeleteDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceUpdateEnabledDTO;
import com.docpilot.admin.model.vo.agent.AgentInstanceCheckVO;
import com.docpilot.admin.model.vo.agent.AgentInstanceOverviewVO;
import com.docpilot.admin.model.vo.agent.AgentInstanceVO;
import com.docpilot.admin.model.vo.agent.AgentModelVO;
import com.docpilot.admin.service.AgentInstanceService;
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
@RequestMapping("/api/admin/agent")
@RequiredArgsConstructor
@Tag(name = "agent-instance", description = "Agent实例管理接口")
public class AgentInstanceController {

    private final AgentInstanceService agentInstanceService;

    @GetMapping("/instances/overview")
    @Operation(operationId = "getAgentInstanceOverview", summary = "获取Agent实例概览")
    public R<AgentInstanceOverviewVO> getOverview() {
        return R.ok(agentInstanceService.getOverview());
    }

    @GetMapping("/instances")
    @Operation(operationId = "listAgentInstances", summary = "获取Agent实例列表")
    public R<List<AgentInstanceVO>> listInstances(
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "enabled", required = false) Boolean enabled,
        @RequestParam(value = "healthStatus", required = false) String healthStatus
    ) {
        return R.ok(agentInstanceService.listInstances(keyword, enabled, healthStatus));
    }

    @GetMapping("/instance/detail")
    @Operation(operationId = "getAgentInstanceDetail", summary = "获取Agent实例详情")
    public R<AgentInstanceVO> getInstanceDetail(@RequestParam("id") Long id) {
        return R.ok(agentInstanceService.getInstanceDetail(id));
    }

    @PostMapping("/instance/create")
    @Operation(operationId = "createAgentInstance", summary = "创建Agent实例")
    public R<AgentInstanceVO> createInstance(@RequestBody @Valid AgentInstanceCreateDTO dto) {
        return R.ok(agentInstanceService.createInstance(dto));
    }

    @PostMapping("/instance/update")
    @Operation(operationId = "updateAgentInstance", summary = "更新Agent实例")
    public R<AgentInstanceVO> updateInstance(@RequestBody @Valid AgentInstanceUpdateDTO dto) {
        return R.ok(agentInstanceService.updateInstance(dto));
    }

    @PostMapping("/instance/update-enabled")
    @Operation(operationId = "updateAgentInstanceEnabled", summary = "更新Agent实例启用状态")
    public R<Void> updateInstanceEnabled(@RequestBody @Valid AgentInstanceUpdateEnabledDTO dto) {
        agentInstanceService.updateInstanceEnabled(dto);
        return R.ok();
    }

    @PostMapping("/instance/delete")
    @Operation(operationId = "deleteAgentInstance", summary = "删除Agent实例")
    public R<Void> deleteInstance(@RequestBody @Valid AgentInstanceDeleteDTO dto) {
        agentInstanceService.deleteInstance(dto);
        return R.ok();
    }

    @PostMapping("/instance/check")
    @Operation(operationId = "checkAgentInstance", summary = "检测单个Agent实例")
    public R<AgentInstanceCheckVO> checkInstance(@RequestBody @Valid AgentInstanceCheckDTO dto) {
        return R.ok(agentInstanceService.checkInstance(dto));
    }

    @PostMapping("/instances/check")
    @Operation(operationId = "checkAgentInstances", summary = "批量检测Agent实例")
    public R<List<AgentInstanceCheckVO>> checkInstances(
        @RequestBody(required = false) @Valid AgentInstanceBatchCheckDTO dto
    ) {
        return R.ok(agentInstanceService.checkInstances(dto));
    }

    @GetMapping("/instance/models")
    @Operation(operationId = "listAgentInstanceModels", summary = "获取Agent实例模型列表")
    public R<List<AgentModelVO>> listInstanceModels(@RequestParam("id") Long id) {
        return R.ok(agentInstanceService.listInstanceModels(id));
    }
}
