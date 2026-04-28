package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.llm.LlmModelConfigQueryDTO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigDetailVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigVO;

import java.util.List;

public interface LlmModelConfigService {

    List<LlmModelConfigVO> listModelConfigs(LlmModelConfigQueryDTO dto);

    LlmModelConfigDetailVO getModelConfigDetail(Long id);
}
