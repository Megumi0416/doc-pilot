package com.docpilot.admin.service;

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

import java.util.List;

public interface LlmModelConfigService {

    List<LlmModelConfigVO> listModelConfigs(LlmModelConfigQueryDTO dto);

    LlmModelConfigDetailVO getModelConfigDetail(Long id);

    LlmModelConfigDetailVO createModelConfig(LlmModelConfigCreateDTO dto);

    LlmModelConfigDetailVO updateModelConfig(LlmModelConfigUpdateDTO dto);

    void updateModelConfigEnabled(LlmModelConfigUpdateEnabledDTO dto);

    void deleteModelConfig(LlmModelConfigDeleteDTO dto);

    List<LlmModelOptionVO> discoverModels(LlmModelConnectionDTO dto);

    LlmConnectionCheckVO checkConnection(LlmModelConnectionDTO dto);
}
