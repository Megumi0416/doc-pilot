package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.model.dto.llm.LlmModelConfigCreateDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConnectionDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigDeleteDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigQueryDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigUpdateDTO;
import com.docpilot.admin.model.dto.llm.LlmModelConfigUpdateEnabledDTO;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.llm.LlmConnectionCheckVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigDetailVO;
import com.docpilot.admin.model.vo.llm.LlmModelOptionVO;
import com.docpilot.admin.model.vo.llm.LlmModelConfigVO;
import com.docpilot.admin.service.LlmModelConfigService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.llm.mapper.LlmModelConfigMapper;
import com.docpilot.domain.llm.model.entity.LlmModelConfig;
import com.docpilot.infra.llm.LlmApiKeyCipher;
import com.docpilot.infra.llm.LlmConnectionCheckClient;
import com.docpilot.infra.llm.LlmClientException;
import com.docpilot.infra.llm.LlmModelDiscoveryClient;
import com.docpilot.infra.llm.LlmModelOption;
import com.docpilot.infra.llm.LlmProtocolType;
import com.docpilot.infra.llm.LlmRequestSupport;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LlmModelConfigServiceImpl implements LlmModelConfigService {

    private static final int DEFAULT_SORT_ORDER = 100;

    private final LlmModelConfigMapper llmModelConfigMapper;
    private final LlmApiKeyCipher llmApiKeyCipher;
    private final LlmModelDiscoveryClient llmModelDiscoveryClient;
    private final LlmConnectionCheckClient llmConnectionCheckClient;
    private final LlmRequestSupport llmRequestSupport = new LlmRequestSupport();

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

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "模型配置", type = OperationType.CREATE, description = "创建模型配置")
    public LlmModelConfigDetailVO createModelConfig(LlmModelConfigCreateDTO dto) {
        if (dto == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请求参数不能为空");
        }

        String provider = requireText(dto.getProvider(), "提供商不能为空");
        String displayName = requireText(dto.getDisplayName(), "展示名称不能为空");
        String modelName = requireText(dto.getModelName(), "模型名称不能为空");
        String baseUrl = normalizeBaseUrl(dto.getBaseUrl());
        String protocolType = normalizeProtocolType(dto.getProtocolType());

        ensureUniqueConfig(provider, modelName, baseUrl, null);

        LlmModelConfig modelConfig = new LlmModelConfig();
        modelConfig.setProvider(provider);
        modelConfig.setDisplayName(displayName);
        modelConfig.setModelName(modelName);
        modelConfig.setBaseUrl(baseUrl);
        modelConfig.setApiKeyCipher(llmApiKeyCipher.encrypt(dto.getApiKey()));
        modelConfig.setApiKeyMask(llmApiKeyCipher.mask(dto.getApiKey()));
        modelConfig.setProtocolType(protocolType);
        modelConfig.setRemark(normalize(dto.getRemark()));
        modelConfig.setEnabled(dto.getEnabled() == null ? Boolean.TRUE : dto.getEnabled());
        modelConfig.setSortOrder(resolveSortOrder(dto.getSortOrder()));
        modelConfig.setInputPointsPer1kToken(resolvePoints(dto.getInputPointsPer1kToken()));
        modelConfig.setOutputPointsPer1kToken(resolvePoints(dto.getOutputPointsPer1kToken()));
        llmModelConfigMapper.insert(modelConfig);
        return getModelConfigDetail(modelConfig.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "模型配置", type = OperationType.UPDATE, description = "更新模型配置")
    public LlmModelConfigDetailVO updateModelConfig(LlmModelConfigUpdateDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型配置ID不能为空");
        }

        LlmModelConfig modelConfig = getActiveModelConfig(dto.getId());
        String provider = requireText(dto.getProvider(), "提供商不能为空");
        String displayName = requireText(dto.getDisplayName(), "展示名称不能为空");
        String modelName = requireText(dto.getModelName(), "模型名称不能为空");
        String baseUrl = normalizeBaseUrl(dto.getBaseUrl());
        String protocolType = normalizeProtocolType(dto.getProtocolType());

        ensureUniqueConfig(provider, modelName, baseUrl, modelConfig.getId());

        modelConfig.setProvider(provider);
        modelConfig.setDisplayName(displayName);
        modelConfig.setModelName(modelName);
        modelConfig.setBaseUrl(baseUrl);
        modelConfig.setProtocolType(protocolType);
        modelConfig.setRemark(normalize(dto.getRemark()));
        modelConfig.setEnabled(dto.getEnabled() == null ? modelConfig.getEnabled() : dto.getEnabled());
        modelConfig.setSortOrder(dto.getSortOrder() == null ? modelConfig.getSortOrder() : resolveSortOrder(dto.getSortOrder()));
        modelConfig.setInputPointsPer1kToken(dto.getInputPointsPer1kToken() == null
            ? modelConfig.getInputPointsPer1kToken()
            : resolvePoints(dto.getInputPointsPer1kToken()));
        modelConfig.setOutputPointsPer1kToken(dto.getOutputPointsPer1kToken() == null
            ? modelConfig.getOutputPointsPer1kToken()
            : resolvePoints(dto.getOutputPointsPer1kToken()));

        String apiKey = normalize(dto.getApiKey());
        if (apiKey != null) {
            modelConfig.setApiKeyCipher(llmApiKeyCipher.encrypt(apiKey));
            modelConfig.setApiKeyMask(llmApiKeyCipher.mask(apiKey));
        }

        llmModelConfigMapper.updateById(modelConfig);
        return getModelConfigDetail(modelConfig.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "模型配置", type = OperationType.UPDATE, description = "更新模型配置启用状态")
    public void updateModelConfigEnabled(LlmModelConfigUpdateEnabledDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型配置ID不能为空");
        }
        if (dto.getEnabled() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "启用状态不能为空");
        }

        LlmModelConfig modelConfig = getActiveModelConfig(dto.getId());
        modelConfig.setEnabled(dto.getEnabled());
        llmModelConfigMapper.updateById(modelConfig);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "模型配置", type = OperationType.DELETE, description = "删除模型配置")
    public void deleteModelConfig(LlmModelConfigDeleteDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型配置ID不能为空");
        }

        LlmModelConfig modelConfig = getActiveModelConfig(dto.getId());
        modelConfig.setIsDeleted(1);
        llmModelConfigMapper.updateById(modelConfig);
    }

    @Override
    public List<LlmModelOptionVO> discoverModels(LlmModelConnectionDTO dto) {
        if (dto == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请求参数不能为空");
        }
        String baseUrl = normalizeBaseUrl(dto.getBaseUrl());
        String protocolType = normalizeProtocolType(dto.getProtocolType());

        try {
            return llmModelDiscoveryClient.discoverModels(
                    baseUrl,
                    normalize(dto.getApiKey()),
                    LlmProtocolType.valueOf(protocolType)
                ).stream()
                .map(this::toModelOptionVO)
                .toList();
        } catch (LlmClientException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        }
    }

    @Override
    public LlmConnectionCheckVO checkConnection(LlmModelConnectionDTO dto) {
        if (dto == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请求参数不能为空");
        }
        String baseUrl = normalizeBaseUrl(dto.getBaseUrl());
        String protocolType = normalizeProtocolType(dto.getProtocolType());

        LlmConnectionCheckVO vo = new LlmConnectionCheckVO();
        vo.setCheckedAt(LocalDateTime.now());
        try {
            String detail = llmConnectionCheckClient.checkConnection(
                baseUrl,
                normalize(dto.getApiKey()),
                LlmProtocolType.valueOf(protocolType)
            );
            vo.setOnline(true);
            vo.setDetail(detail);
        } catch (LlmClientException e) {
            vo.setOnline(false);
            vo.setDetail(e.getMessage());
        }
        return vo;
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

    private void ensureUniqueConfig(String provider, String modelName, String baseUrl, Long excludedId) {
        LlmModelConfig existing = llmModelConfigMapper.selectOne(new LambdaQueryWrapper<LlmModelConfig>()
            .eq(LlmModelConfig::getProvider, provider)
            .eq(LlmModelConfig::getModelName, modelName)
            .eq(LlmModelConfig::getBaseUrl, baseUrl)
            .ne(excludedId != null, LlmModelConfig::getId, excludedId)
            .last("limit 1"));
        if (existing != null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "相同提供商、模型名和地址的配置已存在");
        }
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

    private LlmModelOptionVO toModelOptionVO(LlmModelOption modelOption) {
        LlmModelOptionVO vo = new LlmModelOptionVO();
        vo.setId(modelOption.id());
        vo.setLabel(modelOption.label());
        return vo;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String requireText(String value, String message) {
        String normalized = normalize(value);
        if (normalized == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, message);
        }
        return normalized;
    }

    private String normalizeBaseUrl(String rawBaseUrl) {
        try {
            return llmRequestSupport.normalizeBaseUrl(requireText(rawBaseUrl, "模型 API 地址不能为空"));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        }
    }

    private String normalizeProtocolType(String protocolType) {
        String normalized = requireText(protocolType, "协议类型不能为空").toUpperCase();
        try {
            return LlmProtocolType.valueOf(normalized).name();
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "协议类型不正确");
        }
    }

    private Integer resolveSortOrder(Integer sortOrder) {
        return sortOrder == null ? DEFAULT_SORT_ORDER : sortOrder;
    }

    private Long resolvePoints(Long points) {
        return points == null || points < 0 ? 0L : points;
    }
}
