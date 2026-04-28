package com.docpilot.admin.service;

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

import java.util.List;

public interface AgentInstanceService {

    AgentInstanceOverviewVO getOverview();

    List<AgentInstanceVO> listInstances(String keyword, Boolean enabled, String healthStatus);

    AgentInstanceVO getInstanceDetail(Long id);

    AgentInstanceVO createInstance(AgentInstanceCreateDTO dto);

    AgentInstanceVO updateInstance(AgentInstanceUpdateDTO dto);

    void updateInstanceEnabled(AgentInstanceUpdateEnabledDTO dto);

    void deleteInstance(AgentInstanceDeleteDTO dto);

    AgentInstanceCheckVO checkInstance(AgentInstanceCheckDTO dto);

    List<AgentInstanceCheckVO> checkInstances(AgentInstanceBatchCheckDTO dto);

    List<AgentModelVO> listInstanceModels(Long id);
}
