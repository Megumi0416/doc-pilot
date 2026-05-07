package com.docpilot.admin.controller;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.vo.agent.AgentUsageByInstanceVO;
import com.docpilot.admin.model.vo.agent.AgentUsageByModelVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDailyTrendVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDetailVO;
import com.docpilot.admin.model.vo.agent.AgentUsageOverviewVO;
import com.docpilot.admin.service.AgentUsageStatsService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/agent/usage")
@RequiredArgsConstructor
@Tag(name = "agent-usage", description = "Agent调试用量统计")
public class AgentUsageStatsController {

    private final AgentUsageStatsService agentUsageStatsService;

    @GetMapping("/overview")
    @Operation(operationId = "getAgentUsageOverview", summary = "获取Agent调试用量概览")
    public R<AgentUsageOverviewVO> getOverview(
        @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(value = "ownerType", required = false) String ownerType,
        @RequestParam(value = "agentInstanceId", required = false) Long agentInstanceId,
        @RequestParam(value = "model", required = false) String model
    ) {
        return R.ok(agentUsageStatsService.getOverview(startDate, endDate, ownerType, agentInstanceId, model));
    }

    @GetMapping("/daily-trend")
    @Operation(operationId = "getAgentUsageDailyTrend", summary = "获取Agent调试用量每日趋势")
    public R<List<AgentUsageDailyTrendVO>> getDailyTrend(
        @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(value = "ownerType", required = false) String ownerType,
        @RequestParam(value = "agentInstanceId", required = false) Long agentInstanceId,
        @RequestParam(value = "model", required = false) String model
    ) {
        return R.ok(agentUsageStatsService.getDailyTrend(startDate, endDate, ownerType, agentInstanceId, model));
    }

    @GetMapping("/by-model")
    @Operation(operationId = "getAgentUsageByModel", summary = "按模型聚合Agent调试用量")
    public R<List<AgentUsageByModelVO>> getByModel(
        @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(value = "ownerType", required = false) String ownerType,
        @RequestParam(value = "agentInstanceId", required = false) Long agentInstanceId
    ) {
        return R.ok(agentUsageStatsService.getByModel(startDate, endDate, ownerType, agentInstanceId));
    }

    @GetMapping("/by-instance")
    @Operation(operationId = "getAgentUsageByInstance", summary = "按Agent实例聚合调试用量")
    public R<List<AgentUsageByInstanceVO>> getByInstance(
        @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(value = "ownerType", required = false) String ownerType,
        @RequestParam(value = "model", required = false) String model
    ) {
        return R.ok(agentUsageStatsService.getByInstance(startDate, endDate, ownerType, model));
    }

    @GetMapping("/details")
    @Operation(operationId = "listAgentUsageDetails", summary = "Agent调试用量明细分页")
    public R<Page<AgentUsageDetailVO>> listDetails(
        @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(value = "ownerType", required = false) String ownerType,
        @RequestParam(value = "agentInstanceId", required = false) Long agentInstanceId,
        @RequestParam(value = "model", required = false) String model,
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "20") Integer pageSize
    ) {
        return R.ok(agentUsageStatsService.listDetails(startDate, endDate, ownerType, agentInstanceId, model, pageNum, pageSize));
    }
}
