package com.docpilot.admin.service;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.vo.agent.AgentUsageByInstanceVO;
import com.docpilot.admin.model.vo.agent.AgentUsageByModelVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDailyTrendVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDetailVO;
import com.docpilot.admin.model.vo.agent.AgentUsageOverviewVO;

import java.time.LocalDate;
import java.util.List;

public interface AgentUsageStatsService {

    AgentUsageOverviewVO getOverview(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model);

    List<AgentUsageDailyTrendVO> getDailyTrend(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model);

    List<AgentUsageByModelVO> getByModel(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId);

    List<AgentUsageByInstanceVO> getByInstance(LocalDate startDate, LocalDate endDate, String ownerType, String model);

    Page<AgentUsageDetailVO> listDetails(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model, Integer pageNum, Integer pageSize);
}
