package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.admin.model.dto.llm.LlmModelConfigQueryDTO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigDetailVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigVO;
import com.docpilot.admin.service.LlmModelConfigService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.llm.mapper.LlmModelConfigMapper;
import com.docpilot.domain.llm.model.entity.LlmModelConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LlmModelConfigServiceImpl implements LlmModelConfigService {

    private final LlmModelConfigMapper llmModelConfigMapper;

    @Override
    public List<LlmModelConfigVO> listModelConfigs(LlmModelConfigQueryDTO dto) {
        String keyword = dto == null ? null : normalize(dto.getKeyword());
        String provider = dto == null ? null : normalize(dto.getProvider());
        String protocolType = dto == null ? null : normalize(dto.getProtocolType());
        Boolean enabled = dto == null ? null : dto.getEnabled();

        LambdaQueryWrapper<LlmModelConfig> query = new LambdaQueryWrapper<LlmModelConfig>()
            .orderByAsc(LlmModelConfig::getSortOrder)
            .orderByDesc(LlmModelConfig::getUpdateTime);

        if (keyword != null) {
            query.and(wrapper -> wrapper
                .like(LlmModelConfig::getDisplayName, keyword)
                .or()
                .like(LlmModelConfig::getModelName, keyword)
                .or()
                .like(LlmModelConfig::getProvider, keyword)
                .or()
                .like(LlmModelConfig::getBaseUrl, keyword));
        }
        if (provider != null) {
            query.eq(LlmModelConfig::getProvider, provider);
        }
        if (protocolType != null) {
            query.eq(LlmModelConfig::getProtocolType, protocolType);
        }
        if (enabled != null) {
            query.eq(LlmModelConfig::getEnabled, enabled);
        }

        return llmModelConfigMapper.selectList(query).stream()
            .map(this::toModelConfigVO)
            .toList();
    }

    @Override
    public LlmModelConfigDetailVO getModelConfigDetail(Long id) {
        LlmModelConfig modelConfig = getActiveModelConfig(id);
        return toModelConfigDetailVO(modelConfig);
    }

    private LlmModelConfig getActiveModelConfig(Long id) {
        if (id == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型配置ID不能为空");
        }
        LlmModelConfig modelConfig = llmModelConfigMapper.selectById(id);
        if (modelConfig == null || modelConfig.getIsDeleted() != null && modelConfig.getIsDeleted() == 1) {
            throw new BusinessException(ResultCode.NOT_FOUND, "模型配置不存在");
        }
        return modelConfig;
    }

    private LlmModelConfigVO toModelConfigVO(LlmModelConfig modelConfig) {
        LlmModelConfigVO vo = new LlmModelConfigVO();
        vo.setId(modelConfig.getId());
        vo.setProvider(modelConfig.getProvider());
        vo.setDisplayName(modelConfig.getDisplayName());
        vo.setModelName(modelConfig.getModelName());
        vo.setBaseUrl(modelConfig.getBaseUrl());
        vo.setProtocolType(modelConfig.getProtocolType());
        vo.setRemark(modelConfig.getRemark());
        vo.setEnabled(modelConfig.getEnabled());
        vo.setSortOrder(modelConfig.getSortOrder());
        vo.setInputPointsPer1kToken(modelConfig.getInputPointsPer1kToken());
        vo.setOutputPointsPer1kToken(modelConfig.getOutputPointsPer1kToken());
        vo.setLastDiscoveredAt(modelConfig.getLastDiscoveredAt());
        vo.setCreateTime(modelConfig.getCreateTime());
        vo.setUpdateTime(modelConfig.getUpdateTime());
        return vo;
    }

    private LlmModelConfigDetailVO toModelConfigDetailVO(LlmModelConfig modelConfig) {
        LlmModelConfigDetailVO vo = new LlmModelConfigDetailVO();
        vo.setId(modelConfig.getId());
        vo.setProvider(modelConfig.getProvider());
        vo.setDisplayName(modelConfig.getDisplayName());
        vo.setModelName(modelConfig.getModelName());
        vo.setBaseUrl(modelConfig.getBaseUrl());
        vo.setApiKeyMask(modelConfig.getApiKeyMask());
        vo.setProtocolType(modelConfig.getProtocolType());
        vo.setRemark(modelConfig.getRemark());
        vo.setEnabled(modelConfig.getEnabled());
        vo.setSortOrder(modelConfig.getSortOrder());
        vo.setInputPointsPer1kToken(modelConfig.getInputPointsPer1kToken());
        vo.setOutputPointsPer1kToken(modelConfig.getOutputPointsPer1kToken());
        vo.setLastModelsJson(modelConfig.getLastModelsJson());
        vo.setLastDiscoveredAt(modelConfig.getLastDiscoveredAt());
        vo.setCreateTime(modelConfig.getCreateTime());
        vo.setUpdateTime(modelConfig.getUpdateTime());
        return vo;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
