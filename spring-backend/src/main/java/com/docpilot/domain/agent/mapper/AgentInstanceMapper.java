package com.docpilot.domain.agent.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface AgentInstanceMapper extends BaseMapper<AgentInstance> {
}
