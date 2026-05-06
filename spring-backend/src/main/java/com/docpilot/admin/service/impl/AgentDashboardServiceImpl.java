package com.docpilot.admin.service.impl;

import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.model.dto.agent.AgentDashboardEnvUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardGatewayRestartDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardLlmConfigUpdateDTO;
import com.docpilot.admin.model.dto.agent.AgentDashboardSkillToggleDTO;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.agent.AgentDashboardActionStatusVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardEnvVarVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLlmConfigVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardLogVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardSkillVO;
import com.docpilot.admin.model.vo.agent.AgentDashboardStatusVO;
import com.docpilot.admin.model.vo.agent.AgentInstanceVO;
import com.docpilot.admin.service.AgentDashboardService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.HermesAgentException;
import com.docpilot.infra.agent.HermesDashboardClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AgentDashboardServiceImpl implements AgentDashboardService {

    private static final String ACTION_GATEWAY_RESTART = "gateway-restart";

    private final AgentInstanceMapper agentInstanceMapper;
    private final HermesDashboardClient hermesDashboardClient;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final ObjectMapper objectMapper;

    @Override
    public AgentDashboardStatusVO getStatus(Long agentInstanceId) {
        AgentInstance instance = getDashboardEnabledInstance(agentInstanceId);
        long startedAt = System.currentTimeMillis();
        JsonNode payload = callDashboard(instance, () -> hermesDashboardClient.getStatus(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher())
        ));
        long latencyMs = System.currentTimeMillis() - startedAt;

        instance.setLastDashboardCheckedAt(LocalDateTime.now());
        instance.setLastDashboardLatencyMs(latencyMs);
        instance.setLastDashboardMessage("Dashboard 状态读取成功");
        agentInstanceMapper.updateById(instance);

        return toStatusVO(instance, payload, latencyMs);
    }

    @Override
    @OperationLog(module = "Agent Dashboard", type = OperationType.UPDATE, description = "重启Agent Gateway")
    public AgentDashboardActionStatusVO restartGateway(AgentDashboardGatewayRestartDTO dto) {
        if (dto == null || dto.getAgentInstanceId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent实例ID不能为空");
        }
        AgentInstance instance = getDashboardEnabledInstance(dto.getAgentInstanceId());
        JsonNode payload = callDashboard(instance, () -> hermesDashboardClient.restartGateway(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher())
        ));
        return toActionStatusVO(payload);
    }

    @Override
    public AgentDashboardActionStatusVO getActionStatus(Long agentInstanceId, String name, Integer lines) {
        AgentInstance instance = getDashboardEnabledInstance(agentInstanceId);
        String actionName = normalize(name) == null ? ACTION_GATEWAY_RESTART : normalize(name);
        if (!ACTION_GATEWAY_RESTART.equals(actionName)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "仅允许查询 gateway-restart 动作");
        }
        JsonNode payload = callDashboard(instance, () -> hermesDashboardClient.getActionStatus(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher()),
            actionName,
            normalizeLines(lines, 200, 500)
        ));
        return toActionStatusVO(payload);
    }

    @Override
    public AgentDashboardLogVO getLogs(
        Long agentInstanceId,
        String file,
        Integer lines,
        String level,
        String component,
        String search
    ) {
        AgentInstance instance = getDashboardEnabledInstance(agentInstanceId);
        String logFile = normalizeLogFile(file);
        JsonNode payload = callDashboard(instance, () -> hermesDashboardClient.getLogs(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher()),
            logFile,
            normalizeLines(lines, 100, 500),
            normalize(level),
            normalize(component),
            normalize(search)
        ));
        AgentDashboardLogVO vo = new AgentDashboardLogVO();
        vo.setFile(logFile);
        vo.setLines(readLines(payload));
        vo.setRawJson(writeJson(payload));
        return vo;
    }

    @Override
    public AgentDashboardLlmConfigVO getLlmConfig(Long agentInstanceId) {
        AgentInstance instance = getDashboardEnabledInstance(agentInstanceId);
        String apiKey = decryptOptional(instance.getDashboardApiKeyCipher());
        JsonNode config = callDashboard(instance, () -> hermesDashboardClient.getConfig(instance.getDashboardBaseUrl(), apiKey));
        JsonNode schema = callDashboard(instance, () -> hermesDashboardClient.getConfigSchema(instance.getDashboardBaseUrl(), apiKey));
        JsonNode modelInfo = callDashboard(instance, () -> hermesDashboardClient.getModelInfo(instance.getDashboardBaseUrl(), apiKey));
        JsonNode env = callDashboard(instance, () -> hermesDashboardClient.getEnv(instance.getDashboardBaseUrl(), apiKey));
        return toLlmConfigVO(instance, config, schema, modelInfo, env);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent Dashboard", type = OperationType.UPDATE, description = "更新Agent LLM配置")
    public AgentDashboardLlmConfigVO updateLlmConfig(AgentDashboardLlmConfigUpdateDTO dto) {
        if (dto == null || dto.getAgentInstanceId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent实例ID不能为空");
        }
        AgentInstance instance = getDashboardEnabledInstance(dto.getAgentInstanceId());
        applyLlmConfig(instance, dto);
        agentInstanceMapper.updateById(instance);

        if (Boolean.TRUE.equals(dto.getApplyToDashboard())) {
            String apiKey = decryptOptional(instance.getDashboardApiKeyCipher());
            JsonNode config = callDashboard(instance, () -> hermesDashboardClient.getConfig(instance.getDashboardBaseUrl(), apiKey));
            JsonNode nextConfig = mergeDashboardConfig(config, instance);
            callDashboard(instance, () -> hermesDashboardClient.updateConfig(instance.getDashboardBaseUrl(), apiKey, nextConfig));
        }
        return getLlmConfig(instance.getId());
    }

    @Override
    @OperationLog(module = "Agent Dashboard", type = OperationType.UPDATE, description = "更新Agent Dashboard环境变量")
    public void updateEnv(AgentDashboardEnvUpdateDTO dto) {
        if (dto == null || dto.getAgentInstanceId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent实例ID不能为空");
        }
        String key = requireText(dto.getKey(), "环境变量Key不能为空");
        String value = requireText(dto.getValue(), "环境变量值不能为空");
        AgentInstance instance = getDashboardEnabledInstance(dto.getAgentInstanceId());
        JsonNode env = callDashboard(instance, () -> hermesDashboardClient.getEnv(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher())
        ));
        Set<String> allowedKeys = readEnvVars(env).stream()
            .map(AgentDashboardEnvVarVO::getKey)
            .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
        if (!allowedKeys.contains(key)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "该环境变量不在Dashboard可配置列表中");
        }
        callDashboard(instance, () -> hermesDashboardClient.updateEnv(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher()),
            key,
            value
        ));
    }

    @Override
    public List<AgentDashboardSkillVO> listSkills(Long agentInstanceId) {
        AgentInstance instance = getDashboardEnabledInstance(agentInstanceId);
        JsonNode payload = callDashboard(instance, () -> hermesDashboardClient.getSkills(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher())
        ));
        return readSkills(payload);
    }

    @Override
    @OperationLog(module = "Agent Dashboard", type = OperationType.UPDATE, description = "切换Agent Skill")
    public List<AgentDashboardSkillVO> toggleSkill(AgentDashboardSkillToggleDTO dto) {
        if (dto == null || dto.getAgentInstanceId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent实例ID不能为空");
        }
        String name = requireText(dto.getName(), "Skill名称不能为空");
        if (dto.getEnabled() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "启用状态不能为空");
        }
        AgentInstance instance = getDashboardEnabledInstance(dto.getAgentInstanceId());
        callDashboard(instance, () -> hermesDashboardClient.toggleSkill(
            instance.getDashboardBaseUrl(),
            decryptOptional(instance.getDashboardApiKeyCipher()),
            name,
            dto.getEnabled()
        ));
        return listSkills(instance.getId());
    }

    private AgentInstance getDashboardEnabledInstance(Long id) {
        if (id == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent实例ID不能为空");
        }
        AgentInstance instance = agentInstanceMapper.selectById(id);
        if (instance == null || Integer.valueOf(1).equals(instance.getIsDeleted())) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent实例不存在");
        }
        if (normalize(instance.getDashboardBaseUrl()) == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "该Agent实例未配置Dashboard地址");
        }
        return instance;
    }

    private JsonNode callDashboard(AgentInstance instance, DashboardCall call) {
        try {
            return call.execute();
        } catch (HermesAgentException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        } catch (Exception e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Dashboard代理请求失败");
        }
    }

    private AgentDashboardStatusVO toStatusVO(AgentInstance instance, JsonNode payload, Long latencyMs) {
        AgentDashboardStatusVO vo = new AgentDashboardStatusVO();
        vo.setAgentInstanceId(instance.getId());
        vo.setAgentName(instance.getName());
        vo.setDashboardBaseUrl(instance.getDashboardBaseUrl());
        vo.setCheckedAt(LocalDateTime.now());
        vo.setLatencyMs(latencyMs);
        vo.setVersion(text(payload, "version"));
        vo.setHermesHome(text(payload, "hermes_home"));
        vo.setConfigPath(text(payload, "config_path"));
        vo.setGatewayRunning(bool(payload, "gateway_running"));
        vo.setGatewayState(text(payload, "gateway_state"));
        vo.setGatewayHealthUrl(text(payload, "gateway_health_url"));
        vo.setGatewayExitReason(text(payload, "gateway_exit_reason"));
        vo.setGatewayUpdatedAt(text(payload, "gateway_updated_at"));
        vo.setActiveSessions(longValue(payload, "active_sessions"));
        vo.setRawJson(writeJson(payload));
        return vo;
    }

    private AgentDashboardActionStatusVO toActionStatusVO(JsonNode payload) {
        AgentDashboardActionStatusVO vo = new AgentDashboardActionStatusVO();
        vo.setName(text(payload, "name"));
        vo.setRunning(bool(payload, "running"));
        Long exitCode = longValue(payload, "exit_code");
        vo.setExitCode(exitCode == null ? null : exitCode.intValue());
        vo.setPid(longValue(payload, "pid"));
        vo.setLines(readLines(payload));
        vo.setRawJson(writeJson(payload));
        return vo;
    }

    private AgentDashboardLlmConfigVO toLlmConfigVO(
        AgentInstance instance,
        JsonNode config,
        JsonNode schema,
        JsonNode modelInfo,
        JsonNode env
    ) {
        AgentDashboardLlmConfigVO vo = new AgentDashboardLlmConfigVO();
        vo.setInstance(toInstanceVO(instance));
        vo.setModelName(firstNonBlank(instance.getModelName(), instance.getDefaultModel()));
        vo.setModelProvider(instance.getModelProvider());
        vo.setModelBaseUrl(instance.getModelBaseUrl());
        vo.setModelApiMode(instance.getModelApiMode());
        vo.setModelContextLength(instance.getModelContextLength());
        vo.setSystemPrompt(instance.getSystemPrompt());
        vo.setInputCreditPer1kTokens(defaultDecimal(instance.getInputCreditPer1kTokens()));
        vo.setOutputCreditPer1kTokens(defaultDecimal(instance.getOutputCreditPer1kTokens()));
        vo.setCacheReadCreditPer1kTokens(defaultDecimal(instance.getCacheReadCreditPer1kTokens()));
        vo.setCacheWriteCreditPer1kTokens(defaultDecimal(instance.getCacheWriteCreditPer1kTokens()));
        vo.setConfigJson(writeJson(config));
        vo.setSchemaJson(writeJson(schema));
        vo.setModelInfoJson(writeJson(modelInfo));
        vo.setEnvVars(readEnvVars(env));
        return vo;
    }

    private AgentInstanceVO toInstanceVO(AgentInstance instance) {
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
        vo.setDashboardBaseUrl(instance.getDashboardBaseUrl());
        vo.setDashboardApiKeyMask(instance.getDashboardApiKeyMask());
        vo.setLastDashboardCheckedAt(instance.getLastDashboardCheckedAt());
        vo.setLastDashboardLatencyMs(instance.getLastDashboardLatencyMs());
        vo.setLastDashboardMessage(instance.getLastDashboardMessage());
        vo.setEnabled(instance.getEnabled());
        vo.setHealthStatus(instance.getHealthStatus());
        vo.setLastHealthCheckedAt(instance.getLastHealthCheckedAt());
        vo.setLastHealthLatencyMs(instance.getLastHealthLatencyMs());
        vo.setLastHealthMessage(instance.getLastHealthMessage());
        vo.setSortOrder(instance.getSortOrder());
        vo.setTodayConversationCount(0L);
        vo.setTodayMessageCount(0L);
        vo.setCreateTime(instance.getCreateTime());
        vo.setUpdateTime(instance.getUpdateTime());
        return vo;
    }

    private void applyLlmConfig(AgentInstance instance, AgentDashboardLlmConfigUpdateDTO dto) {
        String modelName = normalize(dto.getModelName());
        instance.setModelName(modelName);
        instance.setDefaultModel(modelName);
        instance.setModelProvider(normalize(dto.getModelProvider()));
        instance.setModelBaseUrl(normalize(dto.getModelBaseUrl()));
        instance.setModelApiMode(normalize(dto.getModelApiMode()));
        instance.setModelContextLength(dto.getModelContextLength() == null || dto.getModelContextLength() <= 0
            ? null
            : dto.getModelContextLength());
        instance.setModelConfigJson(normalize(dto.getModelConfigJson()));
        instance.setSystemPrompt(normalize(dto.getSystemPrompt()));
        instance.setInputCreditPer1kTokens(defaultDecimal(dto.getInputCreditPer1kTokens()));
        instance.setOutputCreditPer1kTokens(defaultDecimal(dto.getOutputCreditPer1kTokens()));
        instance.setCacheReadCreditPer1kTokens(defaultDecimal(dto.getCacheReadCreditPer1kTokens()));
        instance.setCacheWriteCreditPer1kTokens(defaultDecimal(dto.getCacheWriteCreditPer1kTokens()));
    }

    private JsonNode mergeDashboardConfig(JsonNode config, AgentInstance instance) {
        ObjectNode root = config != null && config.isObject()
            ? (ObjectNode) config.deepCopy()
            : objectMapper.createObjectNode();

        String modelName = firstNonBlank(instance.getModelName(), instance.getDefaultModel());
        if (modelName != null) {
            root.put("model", modelName);
        }
        if (instance.getModelContextLength() == null) {
            root.remove("model_context_length");
        } else {
            root.put("model_context_length", instance.getModelContextLength());
        }

        ObjectNode agent = root.has("agent") && root.get("agent").isObject()
            ? (ObjectNode) root.get("agent")
            : root.putObject("agent");
        if (normalize(instance.getSystemPrompt()) == null) {
            agent.remove("system_prompt");
        } else {
            agent.put("system_prompt", instance.getSystemPrompt());
        }
        return root;
    }

    private List<AgentDashboardEnvVarVO> readEnvVars(JsonNode payload) {
        JsonNode source = payload;
        if (payload != null && payload.has("vars")) {
            source = payload.get("vars");
        } else if (payload != null && payload.has("env")) {
            source = payload.get("env");
        } else if (payload != null && payload.has("items")) {
            source = payload.get("items");
        }

        List<AgentDashboardEnvVarVO> result = new ArrayList<>();
        if (source == null) {
            return result;
        }
        if (source.isArray()) {
            for (JsonNode item : source) {
                result.add(toEnvVarVO(item, text(item, "key", "name")));
            }
            return result;
        }
        if (source.isObject()) {
            Iterator<String> names = source.fieldNames();
            while (names.hasNext()) {
                String name = names.next();
                JsonNode item = source.get(name);
                result.add(toEnvVarVO(item, name));
            }
        }
        return result;
    }

    private AgentDashboardEnvVarVO toEnvVarVO(JsonNode item, String fallbackKey) {
        AgentDashboardEnvVarVO vo = new AgentDashboardEnvVarVO();
        vo.setKey(firstNonBlank(text(item, "key", "name"), fallbackKey));
        vo.setIsSet(bool(item, "is_set", "isSet", "set"));
        vo.setRedactedValue(text(item, "redacted_value", "redactedValue", "value"));
        vo.setDescription(text(item, "description"));
        vo.setUrl(text(item, "url"));
        vo.setCategory(text(item, "category"));
        vo.setIsPassword(bool(item, "is_password", "isPassword"));
        vo.setAdvanced(bool(item, "advanced"));
        return vo;
    }

    private List<AgentDashboardSkillVO> readSkills(JsonNode payload) {
        JsonNode source = payload;
        if (payload != null && payload.has("skills")) {
            source = payload.get("skills");
        } else if (payload != null && payload.has("data")) {
            source = payload.get("data");
        }
        if (source == null || !source.isArray()) {
            return Collections.emptyList();
        }
        List<AgentDashboardSkillVO> result = new ArrayList<>();
        for (JsonNode item : source) {
            AgentDashboardSkillVO vo = new AgentDashboardSkillVO();
            vo.setName(text(item, "name"));
            vo.setDescription(text(item, "description"));
            vo.setSource(text(item, "source"));
            vo.setPath(text(item, "path", "dir"));
            vo.setEnabled(bool(item, "enabled"));
            result.add(vo);
        }
        return result;
    }

    private List<String> readLines(JsonNode payload) {
        JsonNode linesNode = payload == null ? null : payload.get("lines");
        if (linesNode == null || !linesNode.isArray()) {
            return Collections.emptyList();
        }
        List<String> lines = new ArrayList<>();
        for (JsonNode line : linesNode) {
            lines.add(line.isTextual() ? line.asText() : line.toString());
        }
        return lines;
    }

    private String normalizeLogFile(String file) {
        String normalized = normalize(file);
        if (normalized == null) {
            return "agent";
        }
        Set<String> allowed = Set.of("agent", "gateway", "errors");
        if (!allowed.contains(normalized)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "不支持的日志文件");
        }
        return normalized;
    }

    private Integer normalizeLines(Integer lines, int fallback, int max) {
        if (lines == null || lines <= 0) {
            return fallback;
        }
        return Math.min(lines, max);
    }

    private String writeJson(JsonNode node) {
        if (node == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            return node.toString();
        }
    }

    private String decryptOptional(String cipher) {
        return cipher == null || cipher.isBlank() ? null : agentApiKeyCipher.decrypt(cipher);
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

    private String firstNonBlank(String primary, String fallback) {
        String normalized = normalize(primary);
        return normalized == null ? normalize(fallback) : normalized;
    }

    private BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String text(JsonNode node, String... names) {
        if (node == null || names == null) {
            return null;
        }
        for (String name : names) {
            JsonNode value = node.get(name);
            if (value == null || value.isNull()) {
                continue;
            }
            if (value.isTextual() || value.isNumber() || value.isBoolean()) {
                return value.asText();
            }
        }
        return null;
    }

    private Boolean bool(JsonNode node, String... names) {
        if (node == null || names == null) {
            return null;
        }
        for (String name : names) {
            JsonNode value = node.get(name);
            if (value == null || value.isNull()) {
                continue;
            }
            if (value.isBoolean()) {
                return value.asBoolean();
            }
            if (value.isTextual()) {
                return Boolean.parseBoolean(value.asText());
            }
        }
        return null;
    }

    private Long longValue(JsonNode node, String name) {
        JsonNode value = node == null ? null : node.get(name);
        if (value == null || value.isNull()) {
            return null;
        }
        if (value.canConvertToLong()) {
            return value.asLong();
        }
        if (value.isTextual()) {
            try {
                return Long.parseLong(value.asText());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    @FunctionalInterface
    private interface DashboardCall {
        JsonNode execute();
    }
}
