package com.docpilot.domain.llm.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.llm.model.entity.LlmModelConfig;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface LlmModelConfigMapper extends BaseMapper<LlmModelConfig> {
}
