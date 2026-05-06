package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.agent.AgentDashboardEnvUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardGatewayRestartDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardLlmConfigUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardSkillToggleDTO;
import com.docpilot.admin.model.vo.agent.AgentDashboardActionStatusVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLlmConfigVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLogVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardSkillVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardStatusVO;

import java.util.List;

public interface AgentDashboardService {

    AgentDashboardStatusVO getStatus(Long agentInstanceId);

    AgentDashboardActionStatusVO restartGateway(AgentDashboardGatewayRestartDTO dto);

    AgentDashboardActionStatusVO getActionStatus(Long agentInstanceId, String name, Integer lines);

    AgentDashboardLogVO getLogs(
        Long agentInstanceId,
        String file,
        Integer lines,
        String level,
        String component,
        String search
    );

    AgentDashboardLlmConfigVO getLlmConfig(Long agentInstanceId);

    AgentDashboardLlmConfigVO updateLlmConfig(AgentDashboardLlmConfigUpdateDTO dto);

    void updateEnv(AgentDashboardEnvUpdateDTO dto);

    List<AgentDashboardSkillVO> listSkills(Long agentInstanceId);

    List<AgentDashboardSkillVO> toggleSkill(AgentDashboardSkillToggleDTO dto);
}
