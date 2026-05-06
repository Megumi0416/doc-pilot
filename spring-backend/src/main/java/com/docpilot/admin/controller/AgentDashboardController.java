package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.agent.AgentDashboardEnvUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardGatewayRestartDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardLlmConfigUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardSkillToggleDTO;
import com.docpilot.admin.model.vo.agent.AgentDashboardActionStatusVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLlmConfigVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLogVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardSkillVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardStatusVO;
import com.docpilot.admin.service.AgentDashboardService;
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
@RequestMapping("/api/admin/agent/instance/dashboard")
@RequiredArgsConstructor
@Tag(name = "agent-dashboard", description = "Agent Dashboard代理接口")
public class AgentDashboardController {

    private final AgentDashboardService agentDashboardService;

    @GetMapping("/status")
    @Operation(operationId = "getAgentDashboardStatus", summary = "获取Agent Dashboard状态")
    public R<AgentDashboardStatusVO> getStatus(@RequestParam("agentInstanceId") Long agentInstanceId) {
        return R.ok(agentDashboardService.getStatus(agentInstanceId));
    }

    @PostMapping("/gateway-restart")
    @Operation(operationId = "restartAgentDashboardGateway", summary = "重启Agent Gateway")
    public R<AgentDashboardActionStatusVO> restartGateway(
        @RequestBody @Valid AgentDashboardGatewayRestartDTO dto
    ) {
        return R.ok(agentDashboardService.restartGateway(dto));
    }

    @GetMapping("/action-status")
    @Operation(operationId = "getAgentDashboardActionStatus", summary = "获取Agent Dashboard后台动作状态")
    public R<AgentDashboardActionStatusVO> getActionStatus(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "name", required = false) String name,
        @RequestParam(value = "lines", required = false) Integer lines
    ) {
        return R.ok(agentDashboardService.getActionStatus(agentInstanceId, name, lines));
    }

    @GetMapping("/logs")
    @Operation(operationId = "getAgentDashboardLogs", summary = "获取Agent Dashboard日志")
    public R<AgentDashboardLogVO> getLogs(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "file", required = false) String file,
        @RequestParam(value = "lines", required = false) Integer lines,
        @RequestParam(value = "level", required = false) String level,
        @RequestParam(value = "component", required = false) String component,
        @RequestParam(value = "search", required = false) String search
    ) {
        return R.ok(agentDashboardService.getLogs(agentInstanceId, file, lines, level, component, search));
    }

    @GetMapping("/llm-config")
    @Operation(operationId = "getAgentDashboardLlmConfig", summary = "获取Agent Dashboard LLM配置")
    public R<AgentDashboardLlmConfigVO> getLlmConfig(@RequestParam("agentInstanceId") Long agentInstanceId) {
        return R.ok(agentDashboardService.getLlmConfig(agentInstanceId));
    }

    @PostMapping("/llm-config/update")
    @Operation(operationId = "updateAgentDashboardLlmConfig", summary = "更新Agent Dashboard LLM配置")
    public R<AgentDashboardLlmConfigVO> updateLlmConfig(
        @RequestBody @Valid AgentDashboardLlmConfigUpdateDTO dto
    ) {
        return R.ok(agentDashboardService.updateLlmConfig(dto));
    }

    @PostMapping("/env/update")
    @Operation(operationId = "updateAgentDashboardEnv", summary = "更新Agent Dashboard环境变量")
    public R<Void> updateEnv(@RequestBody @Valid AgentDashboardEnvUpdateDTO dto) {
        agentDashboardService.updateEnv(dto);
        return R.ok();
    }

    @GetMapping("/skills")
    @Operation(operationId = "listAgentDashboardSkills", summary = "获取Agent Dashboard Skills")
    public R<List<AgentDashboardSkillVO>> listSkills(@RequestParam("agentInstanceId") Long agentInstanceId) {
        return R.ok(agentDashboardService.listSkills(agentInstanceId));
    }

    @PostMapping("/skill/toggle")
    @Operation(operationId = "toggleAgentDashboardSkill", summary = "切换Agent Dashboard Skill")
    public R<List<AgentDashboardSkillVO>> toggleSkill(
        @RequestBody @Valid AgentDashboardSkillToggleDTO dto
    ) {
        return R.ok(agentDashboardService.toggleSkill(dto));
    }
}
