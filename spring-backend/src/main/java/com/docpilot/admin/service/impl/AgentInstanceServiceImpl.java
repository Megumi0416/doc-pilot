package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.model.dto.agent.AgentInstanceBatchCheckDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceCheckDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceCreateDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceDeleteDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceUpdateEnabledDTO;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.agent.AgentInstanceCheckVO;
import com.docpilot.admin.model.vo.agent.AgentInstanceOverviewVO;
import com.docpilot.admin.model.vo.agent.AgentInstanceVO;
import com.docpilot.admin.model.vo.agent.AgentModelVO;
import com.docpilot.admin.service.AgentInstanceService;
import com.docpilot.admin.util.SecurityUtils;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentInstanceHealthLogMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.mapper.AgentMessageMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentInstanceHealthLog;
import com.docpilot.domain.agent.model.entity.AgentMessage;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.HermesAgentClient;
import com.docpilot.infra.agent.HermesAgentException;
import com.docpilot.infra.agent.HermesModelOption;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AgentInstanceServiceImpl implements AgentInstanceService {

    private static final String HEALTH_UNKNOWN = "UNKNOWN";
    private static final String HEALTH_ONLINE = "ONLINE";
    private static final String HEALTH_OFFLINE = "OFFLINE";
    private static final String HEALTH_ERROR = "ERROR";
    private static final int DEFAULT_SORT_ORDER = 100;
    private static final String DEFAULT_PARENT_WORKSPACE_PATH = "/opt/workspace";

    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentInstanceHealthLogMapper agentInstanceHealthLogMapper;
    private final AgentMessageMapper agentMessageMapper;
    private final HermesAgentClient hermesAgentClient;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final ObjectMapper objectMapper;

    @Override
    public AgentInstanceOverviewVO getOverview() {
        List<AgentInstance> instances = agentInstanceMapper.selectList(new LambdaQueryWrapper<AgentInstance>()
            .orderByAsc(AgentInstance::getSortOrder)
            .orderByDesc(AgentInstance::getUpdateTime));

        long healthyCount = instances.stream()
            .filter(instance -> Boolean.TRUE.equals(instance.getEnabled()))
            .filter(instance -> HEALTH_ONLINE.equals(instance.getHealthStatus()))
            .count();
        long abnormalCount = instances.stream()
            .filter(instance -> HEALTH_OFFLINE.equals(instance.getHealthStatus()) || HEALTH_ERROR.equals(instance.getHealthStatus()))
            .count();
        long latencyCount = instances.stream()
            .filter(instance -> instance.getLastHealthLatencyMs() != null)
            .count();
        long averageLatency = latencyCount == 0
            ? 0L
            : Math.round(instances.stream()
                .filter(instance -> instance.getLastHealthLatencyMs() != null)
                .mapToLong(AgentInstance::getLastHealthLatencyMs)
                .average()
                .orElse(0D));

        UsageSummary usageSummary = queryTodayUsageSummary();

        AgentInstanceOverviewVO vo = new AgentInstanceOverviewVO();
        vo.setTotalCount((long) instances.size());
        vo.setHealthyCount(healthyCount);
        vo.setAbnormalCount(abnormalCount);
        vo.setTodayConversationCount(usageSummary.todayConversationCount());
        vo.setTodayMessageCount(usageSummary.todayMessageCount());
        vo.setAverageLatencyMs(averageLatency);
        return vo;
    }

    @Override
    public List<AgentInstanceVO> listInstances(String keyword, Boolean enabled, String healthStatus) {
        LambdaQueryWrapper<AgentInstance> query = new LambdaQueryWrapper<AgentInstance>()
            .orderByAsc(AgentInstance::getSortOrder)
            .orderByDesc(AgentInstance::getUpdateTime);

        String normalizedKeyword = normalize(keyword);
        if (normalizedKeyword != null) {
            query.and(wrapper -> wrapper
                .like(AgentInstance::getName, normalizedKeyword)
                .or()
                .like(AgentInstance::getCode, normalizedKeyword)
                .or()
                .like(AgentInstance::getBaseUrl, normalizedKeyword));
        }
        if (enabled != null) {
            query.eq(AgentInstance::getEnabled, enabled);
        }
        String normalizedHealthStatus = normalizeHealthStatus(healthStatus);
        if (normalizedHealthStatus != null) {
            query.eq(AgentInstance::getHealthStatus, normalizedHealthStatus);
        }

        List<AgentInstance> instances = agentInstanceMapper.selectList(query);
        Map<Long, UsageStats> usageStatsMap = queryUsageStatsMap(instances.stream()
            .map(AgentInstance::getId)
            .filter(Objects::nonNull)
            .toList());

        return instances.stream()
            .map(instance -> toInstanceVO(instance, usageStatsMap.get(instance.getId())))
            .toList();
    }

    @Override
    public AgentInstanceVO getInstanceDetail(Long id) {
        AgentInstance instance = getActiveInstance(id);
        UsageStats usageStats = queryUsageStatsMap(Collections.singletonList(instance.getId())).get(instance.getId());
        return toInstanceVO(instance, usageStats);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent实例", type = OperationType.CREATE, description = "创建Agent实例")
    public AgentInstanceVO createInstance(AgentInstanceCreateDTO dto) {
        if (dto == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请求参数不能为空");
        }
        String code = requireText(dto.getCode(), "实例编码不能为空");
        ensureCodeUnique(code, null);

        AgentInstance instance = new AgentInstance();
        instance.setName(requireText(dto.getName(), "实例名称不能为空"));
        instance.setCode(code);
        instance.setDescription(normalize(dto.getDescription()));
        instance.setBaseUrl(normalizeBaseUrl(dto.getBaseUrl()));
        instance.setApiKeyCipher(agentApiKeyCipher.encrypt(dto.getApiKey()));
        instance.setApiKeyMask(agentApiKeyCipher.mask(dto.getApiKey()));
        instance.setWorkspacePath(normalizeWorkspacePathOrDefault(dto.getWorkspacePath()));
        instance.setSystemPrompt(normalize(dto.getSystemPrompt()));
        instance.setEnabled(dto.getEnabled() == null ? Boolean.TRUE : dto.getEnabled());
        instance.setWebEnabled(Boolean.TRUE.equals(dto.getWebEnabled()));
        instance.setWebDefault(Boolean.TRUE.equals(dto.getWebDefault()));
        normalizeWebFlags(instance);
        applyCreditRates(instance, dto.getInputCreditPer1kTokens(), dto.getOutputCreditPer1kTokens(),
            dto.getCacheReadCreditPer1kTokens(), dto.getCacheWriteCreditPer1kTokens());
        instance.setHealthStatus(HEALTH_UNKNOWN);
        instance.setSortOrder(resolveSortOrder(dto.getSortOrder()));
        agentInstanceMapper.insert(instance);
        clearOtherWebDefaultsIfNeeded(instance);
        return getInstanceDetail(instance.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent实例", type = OperationType.UPDATE, description = "更新Agent实例")
    public AgentInstanceVO updateInstance(AgentInstanceUpdateDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "实例ID不能为空");
        }
        AgentInstance instance = getActiveInstance(dto.getId());
        String code = requireText(dto.getCode(), "实例编码不能为空");
        ensureCodeUnique(code, instance.getId());

        instance.setName(requireText(dto.getName(), "实例名称不能为空"));
        instance.setCode(code);
        instance.setDescription(normalize(dto.getDescription()));
        instance.setBaseUrl(normalizeBaseUrl(dto.getBaseUrl()));
        instance.setWorkspacePath(normalizeWorkspacePathForUpdate(dto.getWorkspacePath(), instance.getWorkspacePath()));
        instance.setSystemPrompt(normalize(dto.getSystemPrompt()));
        instance.setEnabled(dto.getEnabled() == null ? instance.getEnabled() : dto.getEnabled());
        instance.setWebEnabled(dto.getWebEnabled() == null ? instance.getWebEnabled() : dto.getWebEnabled());
        instance.setWebDefault(dto.getWebDefault() == null ? instance.getWebDefault() : dto.getWebDefault());
        normalizeWebFlags(instance);
        applyCreditRates(instance, dto.getInputCreditPer1kTokens(), dto.getOutputCreditPer1kTokens(),
            dto.getCacheReadCreditPer1kTokens(), dto.getCacheWriteCreditPer1kTokens());
        instance.setSortOrder(dto.getSortOrder() == null ? instance.getSortOrder() : resolveSortOrder(dto.getSortOrder()));
        if (normalize(dto.getApiKey()) != null) {
            instance.setApiKeyCipher(agentApiKeyCipher.encrypt(dto.getApiKey()));
            instance.setApiKeyMask(agentApiKeyCipher.mask(dto.getApiKey()));
        }

        agentInstanceMapper.updateById(instance);
        clearOtherWebDefaultsIfNeeded(instance);
        return getInstanceDetail(instance.getId());
    }

    private void normalizeWebFlags(AgentInstance instance) {
        if (Boolean.TRUE.equals(instance.getWebDefault())) {
            instance.setWebEnabled(Boolean.TRUE);
            return;
        }
        if (!Boolean.TRUE.equals(instance.getWebEnabled())) {
            instance.setWebDefault(Boolean.FALSE);
        }
    }

    private void clearOtherWebDefaultsIfNeeded(AgentInstance instance) {
        if (instance == null || instance.getId() == null || !Boolean.TRUE.equals(instance.getWebDefault())) {
            return;
        }
        agentInstanceMapper.update(null, new LambdaUpdateWrapper<AgentInstance>()
            .set(AgentInstance::getWebDefault, Boolean.FALSE)
            .eq(AgentInstance::getIsDeleted, 0)
            .ne(AgentInstance::getId, instance.getId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent实例", type = OperationType.UPDATE, description = "更新Agent实例启用状态")
    public void updateInstanceEnabled(AgentInstanceUpdateEnabledDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "实例ID不能为空");
        }
        if (dto.getEnabled() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "启用状态不能为空");
        }
        AgentInstance instance = getActiveInstance(dto.getId());
        instance.setEnabled(dto.getEnabled());
        agentInstanceMapper.updateById(instance);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent实例", type = OperationType.DELETE, description = "删除Agent实例")
    public void deleteInstance(AgentInstanceDeleteDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "实例ID不能为空");
        }
        AgentInstance instance = getActiveInstance(dto.getId());
        agentInstanceMapper.deleteById(instance.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public AgentInstanceCheckVO checkInstance(AgentInstanceCheckDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "实例ID不能为空");
        }
        return executeHealthCheck(getActiveInstance(dto.getId()), requireCurrentAdminUserId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<AgentInstanceCheckVO> checkInstances(AgentInstanceBatchCheckDTO dto) {
        List<Long> requestedIds = dto == null ? Collections.emptyList() : dto.getIds();
        List<AgentInstance> instances = resolveInstancesForBatchCheck(requestedIds);
        Long adminUserId = requireCurrentAdminUserId();
        List<AgentInstanceCheckVO> results = new ArrayList<>();
        for (AgentInstance instance : instances) {
            results.add(executeHealthCheck(instance, adminUserId));
        }
        return results;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<AgentModelVO> listInstanceModels(Long id) {
        AgentInstance instance = getActiveInstance(id);
        try {
            List<AgentModelVO> models = hermesAgentClient
                .listModels(instance.getBaseUrl(), agentApiKeyCipher.decrypt(instance.getApiKeyCipher()))
                .stream()
                .map(this::toModelVO)
                .toList();

            instance.setLastModelsJson(serializeModels(models));
            agentInstanceMapper.updateById(instance);
            return models;
        } catch (HermesAgentException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        }
    }

    private List<AgentInstance> resolveInstancesForBatchCheck(Collection<Long> ids) {
        LambdaQueryWrapper<AgentInstance> query = new LambdaQueryWrapper<AgentInstance>()
            .orderByAsc(AgentInstance::getSortOrder)
            .orderByDesc(AgentInstance::getUpdateTime);

        if (ids != null) {
            Set<Long> normalizedIds = ids.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
            if (!normalizedIds.isEmpty()) {
                query.in(AgentInstance::getId, normalizedIds);
            }
        }

        return agentInstanceMapper.selectList(query);
    }

    private AgentInstanceCheckVO executeHealthCheck(AgentInstance instance, Long adminUserId) {
        long startedAt = System.currentTimeMillis();
        LocalDateTime checkedAt = LocalDateTime.now();
        String healthStatus = HEALTH_ONLINE;
        String message;
        Long latencyMs;

        try {
            message = "Health 返回：" + hermesAgentClient.checkHealth(
                instance.getBaseUrl(),
                agentApiKeyCipher.decrypt(instance.getApiKeyCipher())
            );
            latencyMs = System.currentTimeMillis() - startedAt;
        } catch (HermesAgentException e) {
            healthStatus = HEALTH_OFFLINE;
            message = e.getMessage();
            latencyMs = System.currentTimeMillis() - startedAt;
        } catch (BusinessException e) {
            healthStatus = HEALTH_ERROR;
            message = e.getMessage();
            latencyMs = System.currentTimeMillis() - startedAt;
        } catch (Exception e) {
            healthStatus = HEALTH_ERROR;
            message = "Agent 健康检测失败";
            latencyMs = System.currentTimeMillis() - startedAt;
        }

        instance.setHealthStatus(healthStatus);
        instance.setLastHealthCheckedAt(checkedAt);
        instance.setLastHealthLatencyMs(latencyMs);
        instance.setLastHealthMessage(message);
        agentInstanceMapper.updateById(instance);

        AgentInstanceHealthLog log = new AgentInstanceHealthLog();
        log.setAgentInstanceId(instance.getId());
        log.setStatus(healthStatus);
        log.setLatencyMs(latencyMs);
        log.setMessage(message);
        log.setCheckedBy(adminUserId);
        log.setCheckedAt(checkedAt);
        agentInstanceHealthLogMapper.insert(log);

        return toCheckVO(instance);
    }

    private AgentInstance getActiveInstance(Long id) {
        if (id == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "实例ID不能为空");
        }
        AgentInstance instance = agentInstanceMapper.selectById(id);
        if (instance == null || instance.getIsDeleted() != null && instance.getIsDeleted() == 1) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent 实例不存在");
        }
        return instance;
    }

    private void ensureCodeUnique(String code, Long excludedId) {
        AgentInstance existing = agentInstanceMapper.selectOne(new LambdaQueryWrapper<AgentInstance>()
            .eq(AgentInstance::getCode, code)
            .ne(excludedId != null, AgentInstance::getId, excludedId)
            .last("limit 1"));
        if (existing != null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例编码已存在");
        }
    }

    private String serializeModels(List<AgentModelVO> models) {
        try {
            return objectMapper.writeValueAsString(models);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private UsageSummary queryTodayUsageSummary() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        Map<String, Object> row = agentMessageMapper.selectMaps(new QueryWrapper<AgentMessage>()
            .select("COUNT(DISTINCT conversation_id) AS today_conversation_count", "COUNT(*) AS today_message_count")
            .ge("create_time", startOfDay))
            .stream()
            .findFirst()
            .orElse(Collections.emptyMap());
        return new UsageSummary(
            readMapLong(row, "today_conversation_count", "todayconversationcount"),
            readMapLong(row, "today_message_count", "todaymessagecount")
        );
    }

    private Map<Long, UsageStats> queryUsageStatsMap(List<Long> agentInstanceIds) {
        if (agentInstanceIds == null || agentInstanceIds.isEmpty()) {
            return Collections.emptyMap();
        }

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        List<Map<String, Object>> rows = agentMessageMapper.selectMaps(new QueryWrapper<AgentMessage>()
            .select(
                "agent_instance_id AS agent_instance_id",
                "COUNT(DISTINCT conversation_id) AS today_conversation_count",
                "COUNT(*) AS today_message_count"
            )
            .in("agent_instance_id", agentInstanceIds)
            .ge("create_time", startOfDay)
            .groupBy("agent_instance_id"));

        Map<Long, UsageStats> usageStatsMap = new LinkedHashMap<>();
        for (Map<String, Object> row : rows) {
            Long agentInstanceId = readNullableMapLong(row, "agent_instance_id", "agentinstanceid");
            if (agentInstanceId == null) {
                continue;
            }
            usageStatsMap.put(agentInstanceId, new UsageStats(
                readMapLong(row, "today_conversation_count", "todayconversationcount"),
                readMapLong(row, "today_message_count", "todaymessagecount")
            ));
        }
        return usageStatsMap;
    }

    private AgentInstanceVO toInstanceVO(AgentInstance instance, UsageStats usageStats) {
        AgentInstanceVO vo = new AgentInstanceVO();
        vo.setId(instance.getId());
        vo.setName(instance.getName());
        vo.setCode(instance.getCode());
        vo.setDescription(instance.getDescription());
        vo.setBaseUrl(instance.getBaseUrl());
        vo.setApiKeyMask(instance.getApiKeyMask());
        vo.setDefaultModel(instance.getDefaultModel());
        vo.setModelName(firstNonBlank(instance.getModelName(), instance.getDefaultModel()));
        vo.setModelProvider(instance.getModelProvider());
        vo.setModelBaseUrl(instance.getModelBaseUrl());
        vo.setModelApiMode(instance.getModelApiMode());
        vo.setModelContextLength(instance.getModelContextLength());
        vo.setModelConfigJson(instance.getModelConfigJson());
        vo.setInputCreditPer1kTokens(defaultDecimal(instance.getInputCreditPer1kTokens()));
        vo.setOutputCreditPer1kTokens(defaultDecimal(instance.getOutputCreditPer1kTokens()));
        vo.setCacheReadCreditPer1kTokens(defaultDecimal(instance.getCacheReadCreditPer1kTokens()));
        vo.setCacheWriteCreditPer1kTokens(defaultDecimal(instance.getCacheWriteCreditPer1kTokens()));
        vo.setSystemPrompt(instance.getSystemPrompt());
        vo.setWorkspacePath(instance.getWorkspacePath());
        vo.setEnabled(instance.getEnabled());
        vo.setWebEnabled(Boolean.TRUE.equals(instance.getWebEnabled()));
        vo.setWebDefault(Boolean.TRUE.equals(instance.getWebDefault()));
        vo.setHealthStatus(defaultIfBlank(instance.getHealthStatus(), HEALTH_UNKNOWN));
        vo.setLastHealthCheckedAt(instance.getLastHealthCheckedAt());
        vo.setLastHealthLatencyMs(instance.getLastHealthLatencyMs());
        vo.setLastHealthMessage(instance.getLastHealthMessage());
        vo.setSortOrder(instance.getSortOrder());
        vo.setTodayConversationCount(usageStats == null ? 0L : usageStats.todayConversationCount());
        vo.setTodayMessageCount(usageStats == null ? 0L : usageStats.todayMessageCount());
        vo.setCreateTime(instance.getCreateTime());
        vo.setUpdateTime(instance.getUpdateTime());
        return vo;
    }

    private AgentInstanceCheckVO toCheckVO(AgentInstance instance) {
        AgentInstanceCheckVO vo = new AgentInstanceCheckVO();
        vo.setId(instance.getId());
        vo.setName(instance.getName());
        vo.setCode(instance.getCode());
        vo.setBaseUrl(instance.getBaseUrl());
        vo.setEnabled(instance.getEnabled());
        vo.setHealthStatus(defaultIfBlank(instance.getHealthStatus(), HEALTH_UNKNOWN));
        vo.setMessage(instance.getLastHealthMessage());
        vo.setCheckedAt(instance.getLastHealthCheckedAt());
        vo.setLatencyMs(instance.getLastHealthLatencyMs());
        return vo;
    }

    private AgentModelVO toModelVO(HermesModelOption modelOption) {
        AgentModelVO vo = new AgentModelVO();
        vo.setId(modelOption.id());
        vo.setLabel(modelOption.label());
        return vo;
    }

    private String normalizeBaseUrl(String rawBaseUrl) {
        try {
            return hermesAgentClient.normalizeBaseUrl(requireText(rawBaseUrl, "Hermes API地址不能为空"));
        } catch (HermesAgentException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        }
    }

    private String normalizeWorkspacePath(String rawPath) {
        String normalized = normalize(rawPath);
        if (normalized == null) {
            return null;
        }
        normalized = normalized.replace('\\', '/').replaceAll("/+$", "");
        if (!normalized.startsWith("/")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "默认父工作路径必须是绝对路径");
        }
        if (normalized.contains("..")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "默认父工作路径不能包含 '..'");
        }
        return normalized;
    }

    private String normalizeWorkspacePathOrDefault(String rawPath) {
        String normalized = normalizeWorkspacePath(rawPath);
        return normalized == null ? DEFAULT_PARENT_WORKSPACE_PATH : normalized;
    }

    private String normalizeWorkspacePathForUpdate(String rawPath, String existingPath) {
        String normalized = normalizeWorkspacePath(rawPath);
        return normalized == null ? existingPath : normalized;
    }

    private String normalizeHealthStatus(String healthStatus) {
        String normalizedHealthStatus = normalize(healthStatus);
        return normalizedHealthStatus == null ? null : normalizedHealthStatus.toUpperCase();
    }

    private Integer resolveSortOrder(Integer sortOrder) {
        return sortOrder == null ? DEFAULT_SORT_ORDER : sortOrder;
    }

    private void applyCreditRates(
        AgentInstance instance,
        BigDecimal inputRate,
        BigDecimal outputRate,
        BigDecimal cacheReadRate,
        BigDecimal cacheWriteRate
    ) {
        instance.setInputCreditPer1kTokens(resolveCreditRate(inputRate));
        instance.setOutputCreditPer1kTokens(resolveCreditRate(outputRate));
        instance.setCacheReadCreditPer1kTokens(resolveCreditRate(cacheReadRate));
        instance.setCacheWriteCreditPer1kTokens(resolveCreditRate(cacheWriteRate));
    }

    private BigDecimal resolveCreditRate(BigDecimal rate) {
        if (rate == null || rate.signum() < 0) {
            return BigDecimal.ZERO.setScale(6, RoundingMode.HALF_UP);
        }
        return rate.setScale(6, RoundingMode.HALF_UP);
    }

    private Long requireCurrentAdminUserId() {
        Long adminUserId = SecurityUtils.getCurrentUserId();
        if (adminUserId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        return adminUserId;
    }

    private String requireText(String value, String message) {
        String normalized = normalize(value);
        if (normalized == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, message);
        }
        return normalized;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String defaultIfBlank(String value, String fallback) {
        String normalized = normalize(value);
        return normalized == null ? fallback : normalized;
    }

    private String firstNonBlank(String primary, String fallback) {
        String normalized = normalize(primary);
        return normalized == null ? normalize(fallback) : normalized;
    }

    private BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private Long readLong(Object value) {
        if (value == null) {
            return 0L;
        }
        if (value instanceof Long longValue) {
            return longValue;
        }
        if (value instanceof Integer integerValue) {
            return integerValue.longValue();
        }
        if (value instanceof BigDecimal decimalValue) {
            return decimalValue.longValue();
        }
        if (value instanceof Number numberValue) {
            return numberValue.longValue();
        }
        if (value instanceof String stringValue) {
            try {
                return Long.parseLong(stringValue);
            } catch (NumberFormatException ignored) {
                return 0L;
            }
        }
        return 0L;
    }

    private Long readMapLong(Map<String, Object> row, String... keys) {
        Long value = readNullableMapLong(row, keys);
        return value == null ? 0L : value;
    }

    private Long readNullableMapLong(Map<String, Object> row, String... keys) {
        if (row == null || row.isEmpty() || keys == null || keys.length == 0) {
            return null;
        }
        for (String key : keys) {
            if (key == null || key.isBlank()) {
                continue;
            }
            if (row.containsKey(key)) {
                return readLong(row.get(key));
            }
        }
        return null;
    }

    private record UsageStats(Long todayConversationCount, Long todayMessageCount) {
    }

    private record UsageSummary(Long todayConversationCount, Long todayMessageCount) {
    }
}
