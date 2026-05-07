package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.model.dto.agent.AgentChatStreamDTO;
import com.docpilot.admin.model.dto.agent.AgentConnectionDTO;
import com.docpilot.admin.model.dto.agent.AgentCreateConversationDTO;
import com.docpilot.admin.model.dto.agent.AgentDeleteConversationDTO;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.agent.AgentConnectionCheckVO;
import com.docpilot.admin.model.vo.agent.AgentConversationDetailVO;
import com.docpilot.admin.model.vo.agent.AgentConversationSummaryVO;
import com.docpilot.admin.model.vo.agent.AgentCreditUsageVO;
import com.docpilot.admin.model.vo.agent.AgentMessageVO;
import com.docpilot.admin.model.vo.agent.AgentModelVO;
import com.docpilot.admin.model.vo.agent.AgentToolCallVO;
import com.docpilot.admin.service.AgentDebugService;
import com.docpilot.admin.util.SecurityUtils;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentConversationMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.mapper.AgentMessageMapper;
import com.docpilot.domain.agent.mapper.AgentResponseUsageMapper;
import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentMessage;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.HermesAgentClient;
import com.docpilot.infra.agent.HermesAgentException;
import com.docpilot.infra.agent.HermesChatMessage;
import com.docpilot.infra.agent.HermesContextUsageReport;
import com.docpilot.infra.agent.HermesDashboardClient;
import com.docpilot.infra.agent.HermesModelOption;
import com.docpilot.infra.agent.HermesResponseStreamRequest;
import com.docpilot.infra.agent.HermesStreamCapture;
import com.docpilot.infra.agent.HermesTokenUsage;
import com.docpilot.infra.agent.HermesToolCallSnapshot;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AgentDebugServiceImpl implements AgentDebugService {

    private static final String OWNER_TYPE_ADMIN = "ADMIN";
    private static final String SCENE_ADMIN_DEBUG = "ADMIN_DEBUG";
    private static final String ROLE_USER = "user";
    private static final String ROLE_ASSISTANT = "assistant";
    private static final String API_MODE_RESPONSES = "RESPONSES";
    private static final String USAGE_SOURCE_DASHBOARD = "DASHBOARD";
    private static final String USAGE_SOURCE_DASHBOARD_DERIVED = "DASHBOARD_DERIVED";
    private static final String USAGE_SOURCE_STREAM_DIAGNOSTIC = "STREAM_DIAGNOSTIC";
    private static final String USAGE_STATUS_COMPLETE = "COMPLETE";
    private static final String USAGE_STATUS_PARTIAL = "PARTIAL";
    private static final String USAGE_STATUS_FAILED = "FAILED";
    private static final String BILLING_STATUS_PENDING = "PENDING";
    private static final String BILLING_STATUS_IGNORED = "IGNORED";
    private static final String DEFAULT_TITLE = "新会话";
    private static final int MAX_TITLE_LENGTH = 40;
    private static final int MAX_DB_TITLE_LENGTH = 128;
    private static final int MAX_MODEL_LENGTH = 128;

    private final AgentConversationMapper agentConversationMapper;
    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentMessageMapper agentMessageMapper;
    private final AgentResponseUsageMapper agentResponseUsageMapper;
    private final HermesAgentClient hermesAgentClient;
    private final HermesDashboardClient hermesDashboardClient;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final ObjectMapper objectMapper;

    @Override
    public List<AgentConversationSummaryVO> listConversations(String keyword) {
        Long adminUserId = requireCurrentAdminUserId();
        LambdaQueryWrapper<AgentConversation> query = ownedConversationQuery(adminUserId)
            .orderByDesc(AgentConversation::getLastMessageAt)
            .orderByDesc(AgentConversation::getUpdateTime);

        String normalizedKeyword = normalize(keyword);
        if (normalizedKeyword != null) {
            query.like(AgentConversation::getTitle, normalizedKeyword);
        }

        List<AgentConversation> conversations = agentConversationMapper.selectList(query);
        Map<Long, String> agentInstanceNameMap = loadAgentInstanceNameMap(conversations.stream()
            .map(AgentConversation::getAgentInstanceId)
            .toList());

        return conversations.stream()
            .map(conversation -> toConversationSummaryVO(
                conversation,
                agentInstanceNameMap.get(conversation.getAgentInstanceId())
            ))
            .toList();
    }

    @Override
    public AgentConversationDetailVO getConversationDetail(Long id) {
        Long adminUserId = requireCurrentAdminUserId();
        AgentConversation conversation = getOwnedConversation(id, adminUserId);
        BigDecimal conversationTotalCredits = defaultDecimal(conversation.getTotalCredits());
        List<AgentMessageVO> messages = listConversationMessages(conversation.getId()).stream()
            .map(message -> toMessageVO(message, conversationTotalCredits))
            .toList();
        String agentInstanceName = loadAgentInstanceNameMap(Collections.singletonList(conversation.getAgentInstanceId()))
            .get(conversation.getAgentInstanceId());
        return toConversationDetailVO(conversation, agentInstanceName, messages);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent调试", type = OperationType.CREATE, description = "创建Agent会话")
    public AgentConversationSummaryVO createConversation(AgentCreateConversationDTO dto) {
        Long adminUserId = requireCurrentAdminUserId();
        AgentInstance agentInstance = getEnabledAgentInstance(dto.getAgentInstanceId());
        AgentConversation conversation = new AgentConversation();
        conversation.setOwnerType(OWNER_TYPE_ADMIN);
        conversation.setOwnerId(adminUserId);
        conversation.setScene(SCENE_ADMIN_DEBUG);
        conversation.setTitle(truncate(defaultIfBlank(dto.getTitle(), DEFAULT_TITLE), MAX_DB_TITLE_LENGTH));
        conversation.setModel(resolveConversationModel(dto.getModel(), agentInstance));
        conversation.setAgentInstanceId(agentInstance.getId());
        conversation.setApiMode(API_MODE_RESPONSES);
        conversation.setTotalInputTokens(0L);
        conversation.setTotalOutputTokens(0L);
        conversation.setTotalTokens(0L);
        conversation.setTotalCacheReadTokens(0L);
        conversation.setTotalCacheWriteTokens(0L);
        conversation.setTotalReasoningTokens(0L);
        conversation.setMessageCount(0);
        agentConversationMapper.insert(conversation);
        return toConversationSummaryVO(conversation, agentInstance.getName());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "Agent调试", type = OperationType.DELETE, description = "删除Agent会话")
    public void deleteConversation(AgentDeleteConversationDTO dto) {
        if (dto == null || dto.getId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "会话ID不能为空");
        }
        Long adminUserId = requireCurrentAdminUserId();
        AgentConversation conversation = getOwnedConversation(dto.getId(), adminUserId);
        agentConversationMapper.deleteById(conversation.getId());
        agentMessageMapper.delete(new LambdaUpdateWrapper<AgentMessage>()
            .eq(AgentMessage::getConversationId, conversation.getId()));
    }

    @Override
    public AgentConnectionCheckVO checkConnection(AgentConnectionDTO dto) {
        String baseUrl = requireBaseUrl(dto);
        AgentConnectionCheckVO vo = new AgentConnectionCheckVO();
        vo.setCheckedAt(LocalDateTime.now());
        try {
            String detail = hermesAgentClient.checkHealth(baseUrl, dto.getApiKey());
            vo.setOnline(true);
            vo.setDetail("Health 返回：" + detail);
        } catch (HermesAgentException e) {
            vo.setOnline(false);
            vo.setDetail(e.getMessage());
        }
        return vo;
    }

    @Override
    public List<AgentModelVO> listModels(AgentConnectionDTO dto) {
        String baseUrl = requireBaseUrl(dto);
        try {
            return hermesAgentClient.listModels(baseUrl, dto.getApiKey()).stream()
                .map(this::toModelVO)
                .toList();
        } catch (HermesAgentException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, e.getMessage());
        }
    }

    @Override
    public StreamingResponseBody streamChat(AgentChatStreamDTO dto) {
        Long adminUserId = requireCurrentAdminUserId();
        AgentConversation conversation = getOwnedConversation(dto.getConversationId(), adminUserId);
        AgentInstance agentInstance = getEnabledAgentInstance(dto.getAgentInstanceId());
        String messageContent = requireText(dto.getMessage(), "消息不能为空");
        String model = resolveRequiredModel(dto.getModel(), agentInstance);
        String instructions = resolveInstructions(dto.getTemporarySystemPrompt(), agentInstance);
        String decryptedApiKey = agentApiKeyCipher.decrypt(agentInstance.getApiKeyCipher());
        String previousResponseId = normalize(conversation.getLatestResponseId());
        List<HermesChatMessage> conversationHistory = previousResponseId == null
            ? buildResponsesConversationHistory(conversation.getId())
            : Collections.emptyList();

        int userMessageOrder = nextMessageOrder(conversation.getId());
        AgentMessage userMessage = new AgentMessage();
        userMessage.setConversationId(conversation.getId());
        userMessage.setRole(ROLE_USER);
        userMessage.setContent(messageContent);
        userMessage.setAgentInstanceId(agentInstance.getId());
        userMessage.setAgentInstanceNameSnapshot(agentInstance.getName());
        userMessage.setApiMode(API_MODE_RESPONSES);
        userMessage.setMessageOrder(userMessageOrder);
        agentMessageMapper.insert(userMessage);
        refreshConversationAfterMessage(conversation, model, agentInstance.getId(), messageContent);

        HermesResponseStreamRequest request = new HermesResponseStreamRequest(
            agentInstance.getBaseUrl(),
            decryptedApiKey,
            model,
            messageContent,
            instructions,
            previousResponseId,
            conversationHistory
        );
        return outputStream -> executeStream(
            conversation,
            userMessage.getId(),
            userMessageOrder + 1,
            agentInstance,
            model,
            previousResponseId,
            request,
            outputStream
        );
    }

    private void executeStream(
        AgentConversation conversationSnapshot,
        Long userMessageId,
        int assistantMessageOrder,
        AgentInstance agentInstance,
        String model,
        String previousResponseId,
        HermesResponseStreamRequest request,
        OutputStream outputStream
    ) {
        HermesStreamCapture capture = new HermesStreamCapture(objectMapper);
        String errorMessage = null;

        try {
            hermesAgentClient.streamResponse(request, outputStream, capture);
            capture.completeRunningToolCalls();
        } catch (HermesAgentException e) {
            errorMessage = e.getMessage();
            capture.failRunningToolCalls();
            writeErrorEvent(outputStream, errorMessage);
        } catch (Exception e) {
            errorMessage = "Agent 流式请求失败";
            capture.failRunningToolCalls();
            writeErrorEvent(outputStream, errorMessage);
        }

        AgentMessage assistantMessage = new AgentMessage();
        assistantMessage.setConversationId(conversationSnapshot.getId());
        assistantMessage.setRole(ROLE_ASSISTANT);
        assistantMessage.setContent(resolveAssistantContent(capture));
        assistantMessage.setReasoningContent(blankToNull(capture.getReasoning()));
        assistantMessage.setToolCallsJson(serializeToolCalls(capture.getToolCalls()));
        assistantMessage.setAgentInstanceId(agentInstance.getId());
        assistantMessage.setAgentInstanceNameSnapshot(agentInstance.getName());
        assistantMessage.setModel(model);
        assistantMessage.setModelNameSnapshot(normalize(agentInstance.getModelName()));
        assistantMessage.setApiMode(API_MODE_RESPONSES);
        assistantMessage.setResponseId(blankToNull(capture.getResponseId()));
        assistantMessage.setPreviousResponseId(previousResponseId);
        assistantMessage.setResponseStatus(blankToNull(capture.getResponseStatus()));
        assistantMessage.setRawStreamResponseUsageJson(blankToNull(capture.getRawResponseUsageJson()));
        assistantMessage.setErrorMessage(errorMessage);
        assistantMessage.setMessageOrder(assistantMessageOrder);
        agentMessageMapper.insert(assistantMessage);

        AgentConversation conversation = agentConversationMapper.selectById(conversationSnapshot.getId());
        if (conversation != null) {
            AgentResponseUsage usageRecord = persistResponseUsage(
                conversation,
                userMessageId,
                assistantMessage,
                agentInstance,
                previousResponseId,
                capture,
                errorMessage
            );
            refreshConversationAfterMessage(conversation, model, agentInstance.getId(), null);
            writeContextUsageEvent(outputStream, assistantMessage, usageRecord, capture);
        }
        writeDoneEvent(outputStream);
    }

    private List<HermesChatMessage> buildResponsesConversationHistory(Long conversationId) {
        return listConversationMessages(conversationId).stream()
            .filter(message -> ROLE_USER.equals(message.getRole()) || ROLE_ASSISTANT.equals(message.getRole()))
            .filter(message -> normalize(message.getContent()) != null)
            .map(message -> new HermesChatMessage(message.getRole(), message.getContent()))
            .toList();
    }

    private AgentResponseUsage persistResponseUsage(
        AgentConversation conversation,
        Long userMessageId,
        AgentMessage assistantMessage,
        AgentInstance agentInstance,
        String previousResponseId,
        HermesStreamCapture capture,
        String streamErrorMessage
    ) {
        String responseId = normalize(capture.getResponseId());
        HermesContextUsageReport dashboardReport = null;
        String dashboardError = null;
        if (responseId != null && normalize(agentInstance.getDashboardBaseUrl()) != null) {
            try {
                dashboardReport = hermesDashboardClient.fetchContextUsageByResponse(
                    agentInstance.getDashboardBaseUrl(),
                    decryptOptional(agentInstance.getDashboardApiKeyCipher()),
                    responseId
                );
            } catch (HermesAgentException e) {
                dashboardError = e.getMessage();
            } catch (Exception e) {
                dashboardError = "Dashboard上下文用量查询失败";
            }
        }

        boolean streamFailed = streamErrorMessage != null && !isHermesTerminalSuccess(capture);
        UsageResolution usageResolution = resolveUsage(conversation, capture.getResponseUsage(), dashboardReport, dashboardError, streamFailed);
        AgentResponseUsage usageRecord = buildUsageRecord(
            conversation,
            userMessageId,
            assistantMessage,
            agentInstance,
            previousResponseId,
            capture,
            dashboardReport,
            usageResolution,
            streamErrorMessage
        );
        upsertUsageRecord(usageRecord);
        applyUsageToAssistantMessage(assistantMessage, usageRecord);
        agentMessageMapper.updateById(assistantMessage);
        applyUsageToConversation(conversation, usageRecord);
        return usageRecord;
    }

    private boolean isHermesTerminalSuccess(HermesStreamCapture capture) {
        if (capture == null) {
            return false;
        }
        String status = normalize(capture.getResponseStatus());
        if (status == null) {
            return false;
        }
        String lowered = status.toLowerCase();
        return "completed".equals(lowered)
            || "incomplete".equals(lowered)
            || "cancelled".equals(lowered);
    }

    private UsageResolution resolveUsage(
        AgentConversation conversation,
        HermesTokenUsage streamUsage,
        HermesContextUsageReport dashboardReport,
        String dashboardError,
        boolean streamFailed
    ) {
        if (dashboardReport != null && dashboardReport.usage() != null && dashboardReport.usage().hasAnyToken()) {
            HermesTokenUsage billingUsage = fillUsageFromDashboardDelta(conversation, dashboardReport.usage(), dashboardReport);
            return new UsageResolution(
                billingUsage,
                USAGE_SOURCE_DASHBOARD,
                streamFailed ? USAGE_STATUS_FAILED : USAGE_STATUS_COMPLETE
            );
        }

        HermesTokenUsage derivedUsage = deriveUsageFromDashboardSession(conversation, dashboardReport);
        if (derivedUsage != null && derivedUsage.hasAnyToken()) {
            return new UsageResolution(
                derivedUsage,
                USAGE_SOURCE_DASHBOARD_DERIVED,
                streamFailed ? USAGE_STATUS_FAILED : USAGE_STATUS_PARTIAL
            );
        }

        if (streamUsage != null && streamUsage.hasAnyToken()) {
            return new UsageResolution(
                fillMissingTotals(streamUsage),
                USAGE_SOURCE_STREAM_DIAGNOSTIC,
                streamFailed ? USAGE_STATUS_FAILED : USAGE_STATUS_PARTIAL
            );
        }

        return new UsageResolution(
            new HermesTokenUsage(0L, 0L, 0L, 0L, 0L, 0L),
            dashboardError == null ? USAGE_SOURCE_STREAM_DIAGNOSTIC : USAGE_SOURCE_DASHBOARD_DERIVED,
            (streamFailed || dashboardError != null) ? USAGE_STATUS_FAILED : USAGE_STATUS_PARTIAL
        );
    }

    private HermesTokenUsage fillUsageFromDashboardDelta(
        AgentConversation conversation,
        HermesTokenUsage usage,
        HermesContextUsageReport dashboardReport
    ) {
        Long cacheReadTokens = usage.cacheReadTokens();
        Long cacheWriteTokens = usage.cacheWriteTokens();
        Long reasoningTokens = usage.reasoningTokens();
        HermesTokenUsage liveUsage = dashboardReport == null ? null : dashboardReport.liveSessionUsage();
        if (liveUsage != null) {
            if (cacheReadTokens == null) {
                cacheReadTokens = positiveDelta(liveUsage.cacheReadTokens(), conversation.getTotalCacheReadTokens());
            }
            if (cacheWriteTokens == null) {
                cacheWriteTokens = positiveDelta(liveUsage.cacheWriteTokens(), conversation.getTotalCacheWriteTokens());
            }
            if (reasoningTokens == null) {
                reasoningTokens = positiveDelta(liveUsage.reasoningTokens(), conversation.getTotalReasoningTokens());
            }
        }
        return fillMissingTotals(new HermesTokenUsage(
            usage.inputTokens(),
            usage.outputTokens(),
            usage.totalTokens(),
            cacheReadTokens,
            cacheWriteTokens,
            reasoningTokens
        ));
    }

    private HermesTokenUsage deriveUsageFromDashboardSession(
        AgentConversation conversation,
        HermesContextUsageReport dashboardReport
    ) {
        if (dashboardReport == null || dashboardReport.liveSessionUsage() == null) {
            return null;
        }
        HermesTokenUsage liveUsage = dashboardReport.liveSessionUsage();
        return fillMissingTotals(new HermesTokenUsage(
            positiveDelta(liveUsage.inputTokens(), conversation.getTotalInputTokens()),
            positiveDelta(liveUsage.outputTokens(), conversation.getTotalOutputTokens()),
            positiveDelta(liveUsage.totalTokens(), conversation.getTotalTokens()),
            positiveDelta(liveUsage.cacheReadTokens(), conversation.getTotalCacheReadTokens()),
            positiveDelta(liveUsage.cacheWriteTokens(), conversation.getTotalCacheWriteTokens()),
            positiveDelta(liveUsage.reasoningTokens(), conversation.getTotalReasoningTokens())
        ));
    }

    private HermesTokenUsage fillMissingTotals(HermesTokenUsage usage) {
        if (usage == null) {
            return new HermesTokenUsage(0L, 0L, 0L, 0L, 0L, 0L);
        }
        Long inputTokens = defaultLong(usage.inputTokens());
        Long outputTokens = defaultLong(usage.outputTokens());
        Long totalTokens = usage.totalTokens() == null ? inputTokens + outputTokens : usage.totalTokens();
        return new HermesTokenUsage(
            inputTokens,
            outputTokens,
            defaultLong(totalTokens),
            defaultLong(usage.cacheReadTokens()),
            defaultLong(usage.cacheWriteTokens()),
            defaultLong(usage.reasoningTokens())
        );
    }

    private AgentResponseUsage buildUsageRecord(
        AgentConversation conversation,
        Long userMessageId,
        AgentMessage assistantMessage,
        AgentInstance agentInstance,
        String previousResponseId,
        HermesStreamCapture capture,
        HermesContextUsageReport dashboardReport,
        UsageResolution usageResolution,
        String streamErrorMessage
    ) {
        HermesTokenUsage usage = usageResolution.usage();
        boolean complete = USAGE_STATUS_COMPLETE.equals(usageResolution.status());

        AgentResponseUsage record = new AgentResponseUsage();
        record.setConversationId(conversation.getId());
        record.setRequestMessageId(userMessageId);
        record.setAssistantMessageId(assistantMessage.getId());
        record.setOwnerType(conversation.getOwnerType());
        record.setOwnerId(conversation.getOwnerId());
        record.setScene(conversation.getScene());
        record.setAgentInstanceId(agentInstance.getId());
        record.setAgentInstanceNameSnapshot(agentInstance.getName());
        record.setModel(assistantMessage.getModel());
        record.setModelNameSnapshot(assistantMessage.getModelNameSnapshot());
        record.setApiMode(API_MODE_RESPONSES);
        record.setResponseId(blankToNull(capture.getResponseId()));
        record.setPreviousResponseId(previousResponseId);
        record.setResponseStatus(resolveResponseStatus(capture, dashboardReport, streamErrorMessage));
        record.setInputTokens(defaultLong(usage.inputTokens()));
        record.setOutputTokens(defaultLong(usage.outputTokens()));
        record.setTotalTokens(defaultLong(usage.totalTokens()));
        record.setCacheReadTokens(defaultLong(usage.cacheReadTokens()));
        record.setCacheWriteTokens(defaultLong(usage.cacheWriteTokens()));
        record.setReasoningTokens(defaultLong(usage.reasoningTokens()));
        record.setConversationInputTokens(complete ? safeAdd(conversation.getTotalInputTokens(), record.getInputTokens()) : defaultLong(conversation.getTotalInputTokens()));
        record.setConversationOutputTokens(complete ? safeAdd(conversation.getTotalOutputTokens(), record.getOutputTokens()) : defaultLong(conversation.getTotalOutputTokens()));
        record.setConversationTotalTokens(complete ? safeAdd(conversation.getTotalTokens(), record.getTotalTokens()) : defaultLong(conversation.getTotalTokens()));
        record.setConversationCacheReadTokens(complete ? safeAdd(conversation.getTotalCacheReadTokens(), record.getCacheReadTokens()) : defaultLong(conversation.getTotalCacheReadTokens()));
        record.setConversationCacheWriteTokens(complete ? safeAdd(conversation.getTotalCacheWriteTokens(), record.getCacheWriteTokens()) : defaultLong(conversation.getTotalCacheWriteTokens()));
        record.setConversationReasoningTokens(complete ? safeAdd(conversation.getTotalReasoningTokens(), record.getReasoningTokens()) : defaultLong(conversation.getTotalReasoningTokens()));
        record.setLiveSessionId(dashboardReport == null ? null : dashboardReport.liveSessionId());
        record.setLogicalRootSessionId(dashboardReport == null ? null : dashboardReport.logicalRootSessionId());
        record.setLogicalTipSessionId(dashboardReport == null ? null : dashboardReport.logicalTipSessionId());
        record.setCompressionCount(dashboardReport == null ? null : dashboardReport.compressionCount());
        record.setContextLength(dashboardReport == null ? null : dashboardReport.contextLength());
        record.setContextUsagePercent(dashboardReport == null ? null : dashboardReport.contextUsagePercent());
        record.setUsageSource(usageResolution.source());
        record.setUsageStatus(usageResolution.status());
        record.setRawStreamResponseUsageJson(blankToNull(capture.getRawResponseUsageJson()));
        record.setBillingUsageJson(serializeUsage(usage));
        record.setDashboardReportJson(dashboardReport == null ? null : dashboardReport.rawJson());
        record.setBillingStatus(complete ? BILLING_STATUS_PENDING : BILLING_STATUS_IGNORED);
        applyCreditSnapshot(record, agentInstance);
        return record;
    }

    private void applyCreditSnapshot(AgentResponseUsage record, AgentInstance agentInstance) {
        BigDecimal inputRate = agentInstance == null ? null : agentInstance.getInputCreditPer1kTokens();
        BigDecimal outputRate = agentInstance == null ? null : agentInstance.getOutputCreditPer1kTokens();
        BigDecimal cacheReadRate = agentInstance == null ? null : agentInstance.getCacheReadCreditPer1kTokens();
        BigDecimal cacheWriteRate = agentInstance == null ? null : agentInstance.getCacheWriteCreditPer1kTokens();
        record.setInputRatePer1kTokens(inputRate);
        record.setOutputRatePer1kTokens(outputRate);
        record.setCacheReadRatePer1kTokens(cacheReadRate);
        record.setCacheWriteRatePer1kTokens(cacheWriteRate);

        BigDecimal inputCredits = calculateCredit(record.getInputTokens(), inputRate);
        BigDecimal outputCredits = calculateCredit(record.getOutputTokens(), outputRate);
        BigDecimal cacheReadCredits = calculateCredit(record.getCacheReadTokens(), cacheReadRate);
        BigDecimal cacheWriteCredits = calculateCredit(record.getCacheWriteTokens(), cacheWriteRate);
        record.setInputCredits(inputCredits);
        record.setOutputCredits(outputCredits);
        record.setCacheReadCredits(cacheReadCredits);
        record.setCacheWriteCredits(cacheWriteCredits);
        record.setTotalCredits(inputCredits.add(outputCredits).add(cacheReadCredits).add(cacheWriteCredits));
    }

    private void upsertUsageRecord(AgentResponseUsage record) {
        AgentResponseUsage existing = null;
        if (normalize(record.getResponseId()) != null) {
            existing = agentResponseUsageMapper.selectOne(new LambdaQueryWrapper<AgentResponseUsage>()
                .eq(AgentResponseUsage::getResponseId, record.getResponseId())
                .last("limit 1"));
        }
        if (existing == null && record.getAssistantMessageId() != null) {
            existing = agentResponseUsageMapper.selectOne(new LambdaQueryWrapper<AgentResponseUsage>()
                .eq(AgentResponseUsage::getAssistantMessageId, record.getAssistantMessageId())
                .last("limit 1"));
        }
        if (existing == null) {
            agentResponseUsageMapper.insert(record);
            return;
        }
        record.setId(existing.getId());
        agentResponseUsageMapper.updateById(record);
    }

    private void applyUsageToAssistantMessage(AgentMessage message, AgentResponseUsage usage) {
        message.setInputTokens(usage.getInputTokens());
        message.setOutputTokens(usage.getOutputTokens());
        message.setTotalTokens(usage.getTotalTokens());
        message.setCacheReadTokens(usage.getCacheReadTokens());
        message.setCacheWriteTokens(usage.getCacheWriteTokens());
        message.setReasoningTokens(usage.getReasoningTokens());
        message.setConversationInputTokens(usage.getConversationInputTokens());
        message.setConversationOutputTokens(usage.getConversationOutputTokens());
        message.setConversationTotalTokens(usage.getConversationTotalTokens());
        message.setConversationCacheReadTokens(usage.getConversationCacheReadTokens());
        message.setConversationCacheWriteTokens(usage.getConversationCacheWriteTokens());
        message.setConversationReasoningTokens(usage.getConversationReasoningTokens());
        message.setContextLength(usage.getContextLength());
        message.setContextUsagePercent(usage.getContextUsagePercent());
        message.setUsageStatus(usage.getUsageStatus());
        message.setDashboardReportJson(usage.getDashboardReportJson());
        message.setResponseStatus(usage.getResponseStatus());
        message.setInputCredits(defaultDecimal(usage.getInputCredits()));
        message.setOutputCredits(defaultDecimal(usage.getOutputCredits()));
        message.setCacheReadCredits(defaultDecimal(usage.getCacheReadCredits()));
        message.setCacheWriteCredits(defaultDecimal(usage.getCacheWriteCredits()));
        message.setTotalCredits(defaultDecimal(usage.getTotalCredits()));
    }

    private void applyUsageToConversation(AgentConversation conversation, AgentResponseUsage usage) {
        conversation.setApiMode(API_MODE_RESPONSES);
        conversation.setLatestDashboardSessionId(usage.getLiveSessionId());
        conversation.setLogicalRootSessionId(usage.getLogicalRootSessionId());
        conversation.setLogicalTipSessionId(usage.getLogicalTipSessionId());
        if (USAGE_STATUS_COMPLETE.equals(usage.getUsageStatus())) {
            if (normalize(usage.getResponseId()) != null) {
                conversation.setLatestResponseId(usage.getResponseId());
            }
            conversation.setTotalInputTokens(usage.getConversationInputTokens());
            conversation.setTotalOutputTokens(usage.getConversationOutputTokens());
            conversation.setTotalTokens(usage.getConversationTotalTokens());
            conversation.setTotalCacheReadTokens(usage.getConversationCacheReadTokens());
            conversation.setTotalCacheWriteTokens(usage.getConversationCacheWriteTokens());
            conversation.setTotalReasoningTokens(usage.getConversationReasoningTokens());
            conversation.setTotalCredits(defaultDecimal(conversation.getTotalCredits()).add(defaultDecimal(usage.getTotalCredits())));
        }
    }

    private String resolveResponseStatus(
        HermesStreamCapture capture,
        HermesContextUsageReport dashboardReport,
        String streamErrorMessage
    ) {
        String status = normalize(capture.getResponseStatus());
        if (status != null) {
            return status;
        }
        status = dashboardReport == null ? null : normalize(dashboardReport.responseStatus());
        if (status != null) {
            return status;
        }
        return streamErrorMessage == null ? "completed" : "failed";
    }

    private String serializeUsage(HermesTokenUsage usage) {
        if (usage == null) {
            return null;
        }
        Map<String, Long> payload = new LinkedHashMap<>();
        payload.put("input_tokens", defaultLong(usage.inputTokens()));
        payload.put("output_tokens", defaultLong(usage.outputTokens()));
        payload.put("total_tokens", defaultLong(usage.totalTokens()));
        payload.put("cache_read_tokens", defaultLong(usage.cacheReadTokens()));
        payload.put("cache_write_tokens", defaultLong(usage.cacheWriteTokens()));
        payload.put("reasoning_tokens", defaultLong(usage.reasoningTokens()));
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private Long positiveDelta(Long current, Long previous) {
        if (current == null) {
            return null;
        }
        long delta = current - defaultLong(previous);
        return Math.max(0L, delta);
    }

    private Long safeAdd(Long left, Long right) {
        return defaultLong(left) + defaultLong(right);
    }

    private Long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

    private BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String decryptOptional(String cipher) {
        return cipher == null || cipher.isBlank() ? null : agentApiKeyCipher.decrypt(cipher);
    }

    private String resolveAssistantContent(HermesStreamCapture capture) {
        String content = capture.getContent();
        if (content != null && !content.isBlank()) {
            return content;
        }
        if (!capture.getToolCalls().isEmpty()) {
            return "工具调用已完成。";
        }
        return "";
    }

    private void refreshConversationAfterMessage(
        AgentConversation conversation,
        String model,
        Long agentInstanceId,
        String firstUserMessage
    ) {
        Long messageCount = agentMessageMapper.selectCount(new LambdaQueryWrapper<AgentMessage>()
            .eq(AgentMessage::getConversationId, conversation.getId())
            .eq(AgentMessage::getIsDeleted, 0));
        conversation.setMessageCount(messageCount == null ? 0 : messageCount.intValue());
        conversation.setModel(model);
        conversation.setAgentInstanceId(agentInstanceId);
        conversation.setLastMessageAt(LocalDateTime.now());

        if (conversation.getMessageCount() == 1 && shouldAutoTitle(conversation.getTitle()) && firstUserMessage != null) {
            conversation.setTitle(buildTitle(firstUserMessage));
        }
        agentConversationMapper.updateById(conversation);
    }

    private boolean shouldAutoTitle(String title) {
        return title == null || title.isBlank() || DEFAULT_TITLE.equals(title);
    }

    private String buildTitle(String message) {
        String normalized = message.trim().replaceAll("\\s+", " ");
        if (normalized.isBlank()) {
            return DEFAULT_TITLE;
        }
        if (normalized.length() > MAX_TITLE_LENGTH) {
            normalized = normalized.substring(0, MAX_TITLE_LENGTH) + "...";
        }
        return truncate(normalized, MAX_DB_TITLE_LENGTH);
    }

    private int nextMessageOrder(Long conversationId) {
        AgentMessage lastMessage = agentMessageMapper.selectOne(new LambdaQueryWrapper<AgentMessage>()
            .select(AgentMessage::getId, AgentMessage::getMessageOrder)
            .eq(AgentMessage::getConversationId, conversationId)
            .eq(AgentMessage::getIsDeleted, 0)
            .orderByDesc(AgentMessage::getMessageOrder)
            .last("limit 1"));
        return lastMessage == null || lastMessage.getMessageOrder() == null
            ? 1
            : lastMessage.getMessageOrder() + 1;
    }

    private List<AgentMessage> listConversationMessages(Long conversationId) {
        return agentMessageMapper.selectList(new LambdaQueryWrapper<AgentMessage>()
            .eq(AgentMessage::getConversationId, conversationId)
            .eq(AgentMessage::getIsDeleted, 0)
            .orderByAsc(AgentMessage::getMessageOrder)
            .orderByAsc(AgentMessage::getCreateTime));
    }

    private AgentConversation getOwnedConversation(Long id, Long adminUserId) {
        if (id == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "会话ID不能为空");
        }
        AgentConversation conversation = agentConversationMapper.selectOne(ownedConversationQuery(adminUserId)
            .eq(AgentConversation::getId, id)
            .last("limit 1"));
        if (conversation == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在或无权访问");
        }
        return conversation;
    }

    private LambdaQueryWrapper<AgentConversation> ownedConversationQuery(Long adminUserId) {
        return new LambdaQueryWrapper<AgentConversation>()
            .eq(AgentConversation::getOwnerType, OWNER_TYPE_ADMIN)
            .eq(AgentConversation::getOwnerId, adminUserId)
            .eq(AgentConversation::getScene, SCENE_ADMIN_DEBUG)
            .eq(AgentConversation::getIsDeleted, 0);
    }

    private AgentConversationSummaryVO toConversationSummaryVO(AgentConversation conversation, String agentInstanceName) {
        AgentConversationSummaryVO vo = new AgentConversationSummaryVO();
        vo.setId(conversation.getId());
        vo.setTitle(conversation.getTitle());
        vo.setModel(conversation.getModel());
        vo.setAgentInstanceId(conversation.getAgentInstanceId());
        vo.setAgentInstanceName(agentInstanceName);
        vo.setApiMode(conversation.getApiMode());
        vo.setLatestResponseId(conversation.getLatestResponseId());
        vo.setTotalInputTokens(conversation.getTotalInputTokens());
        vo.setTotalOutputTokens(conversation.getTotalOutputTokens());
        vo.setTotalTokens(conversation.getTotalTokens());
        vo.setTotalCacheReadTokens(conversation.getTotalCacheReadTokens());
        vo.setTotalCacheWriteTokens(conversation.getTotalCacheWriteTokens());
        vo.setTotalCreditUsage(creditUsageTotalOnly(conversation.getTotalCredits()));
        vo.setMessageCount(conversation.getMessageCount());
        vo.setLastMessageAt(conversation.getLastMessageAt());
        vo.setCreateTime(conversation.getCreateTime());
        vo.setUpdateTime(conversation.getUpdateTime());
        return vo;
    }

    private AgentConversationDetailVO toConversationDetailVO(
        AgentConversation conversation,
        String agentInstanceName,
        List<AgentMessageVO> messages
    ) {
        AgentConversationDetailVO vo = new AgentConversationDetailVO();
        vo.setId(conversation.getId());
        vo.setTitle(conversation.getTitle());
        vo.setModel(conversation.getModel());
        vo.setAgentInstanceId(conversation.getAgentInstanceId());
        vo.setAgentInstanceName(agentInstanceName);
        vo.setApiMode(conversation.getApiMode());
        vo.setLatestResponseId(conversation.getLatestResponseId());
        vo.setTotalInputTokens(conversation.getTotalInputTokens());
        vo.setTotalOutputTokens(conversation.getTotalOutputTokens());
        vo.setTotalTokens(conversation.getTotalTokens());
        vo.setTotalCacheReadTokens(conversation.getTotalCacheReadTokens());
        vo.setTotalCacheWriteTokens(conversation.getTotalCacheWriteTokens());
        vo.setTotalCreditUsage(creditUsageTotalOnly(conversation.getTotalCredits()));
        vo.setMessageCount(conversation.getMessageCount());
        vo.setLastMessageAt(conversation.getLastMessageAt());
        vo.setCreateTime(conversation.getCreateTime());
        vo.setUpdateTime(conversation.getUpdateTime());
        vo.setMessages(messages);
        return vo;
    }

    private AgentMessageVO toMessageVO(AgentMessage message, BigDecimal conversationTotalCredits) {
        AgentMessageVO vo = new AgentMessageVO();
        vo.setId(message.getId());
        vo.setRole(message.getRole());
        vo.setContent(message.getContent() == null ? "" : message.getContent());
        vo.setReasoningContent(message.getReasoningContent());
        vo.setToolCalls(parseToolCalls(message.getToolCallsJson()));
        vo.setAgentInstanceId(message.getAgentInstanceId());
        vo.setAgentInstanceNameSnapshot(message.getAgentInstanceNameSnapshot());
        vo.setModel(message.getModel());
        vo.setApiMode(message.getApiMode());
        vo.setResponseId(message.getResponseId());
        vo.setPreviousResponseId(message.getPreviousResponseId());
        vo.setResponseStatus(message.getResponseStatus());
        vo.setInputTokens(message.getInputTokens());
        vo.setOutputTokens(message.getOutputTokens());
        vo.setTotalTokens(message.getTotalTokens());
        vo.setCacheReadTokens(message.getCacheReadTokens());
        vo.setCacheWriteTokens(message.getCacheWriteTokens());
        vo.setReasoningTokens(message.getReasoningTokens());
        vo.setConversationInputTokens(message.getConversationInputTokens());
        vo.setConversationOutputTokens(message.getConversationOutputTokens());
        vo.setConversationTotalTokens(message.getConversationTotalTokens());
        vo.setConversationCacheReadTokens(message.getConversationCacheReadTokens());
        vo.setConversationCacheWriteTokens(message.getConversationCacheWriteTokens());
        vo.setConversationReasoningTokens(message.getConversationReasoningTokens());
        vo.setContextLength(message.getContextLength());
        vo.setContextUsagePercent(message.getContextUsagePercent());
        vo.setUsageStatus(message.getUsageStatus());
        vo.setTurnCreditUsage(creditUsageFromMessage(message));
        vo.setConversationCreditUsage(creditUsageTotalOnly(conversationTotalCredits));
        vo.setCreditUsageStatus(resolveCreditUsageStatus(message.getUsageStatus()));
        vo.setRawStreamResponseUsageJson(message.getRawStreamResponseUsageJson());
        vo.setDashboardReportJson(message.getDashboardReportJson());
        vo.setErrorMessage(message.getErrorMessage());
        vo.setMessageOrder(message.getMessageOrder());
        vo.setCreateTime(message.getCreateTime());
        return vo;
    }

    private AgentModelVO toModelVO(HermesModelOption modelOption) {
        AgentModelVO vo = new AgentModelVO();
        vo.setId(modelOption.id());
        vo.setLabel(modelOption.label());
        return vo;
    }

    private List<AgentToolCallVO> parseToolCalls(String toolCallsJson) {
        if (toolCallsJson == null || toolCallsJson.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(toolCallsJson, new TypeReference<List<AgentToolCallVO>>() {
            });
        } catch (JsonProcessingException ignored) {
            return Collections.emptyList();
        }
    }

    private String serializeToolCalls(List<HermesToolCallSnapshot> toolCalls) {
        if (toolCalls == null || toolCalls.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(toolCalls.stream().map(this::toToolCallVO).toList());
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private AgentToolCallVO toToolCallVO(HermesToolCallSnapshot snapshot) {
        AgentToolCallVO vo = new AgentToolCallVO();
        vo.setAnchorOffset(snapshot.getAnchorOffset());
        vo.setId(snapshot.getId());
        vo.setName(snapshot.getName());
        vo.setPreview(snapshot.getPreview());
        vo.setArgumentsText(snapshot.getArgumentsText());
        vo.setCreatedAt(snapshot.getCreatedAt());
        vo.setUpdatedAt(snapshot.getUpdatedAt());
        vo.setSource(snapshot.getSource());
        vo.setStatus(snapshot.getStatus());
        vo.setStreamIndex(snapshot.getStreamIndex());
        return vo;
    }

    private void writeErrorEvent(OutputStream outputStream, String message) {
        Map<String, String> payload = new LinkedHashMap<>();
        payload.put("message", message == null || message.isBlank() ? "Agent 请求失败" : message);
        try {
            String event = "event: agent.error\n"
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
            // The browser may have already closed the stream; persistence still proceeds.
        }
    }

    private void writeContextUsageEvent(
        OutputStream outputStream,
        AgentMessage assistantMessage,
        AgentResponseUsage usage,
        HermesStreamCapture capture
    ) {
        if (usage == null) {
            return;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messageId", assistantMessage.getId());
        payload.put("responseId", usage.getResponseId());
        payload.put("previousResponseId", usage.getPreviousResponseId());
        payload.put("responseStatus", usage.getResponseStatus());
        payload.put("rawStreamResponseUsageJson", usage.getRawStreamResponseUsageJson());
        payload.put("responseUsage", toUsagePayload(capture == null ? null : capture.getResponseUsage()));
        payload.put("inputTokens", usage.getInputTokens());
        payload.put("outputTokens", usage.getOutputTokens());
        payload.put("totalTokens", usage.getTotalTokens());
        payload.put("cacheReadTokens", usage.getCacheReadTokens());
        payload.put("cacheWriteTokens", usage.getCacheWriteTokens());
        payload.put("reasoningTokens", usage.getReasoningTokens());
        payload.put("conversationInputTokens", usage.getConversationInputTokens());
        payload.put("conversationOutputTokens", usage.getConversationOutputTokens());
        payload.put("conversationTotalTokens", usage.getConversationTotalTokens());
        payload.put("conversationCacheReadTokens", usage.getConversationCacheReadTokens());
        payload.put("conversationCacheWriteTokens", usage.getConversationCacheWriteTokens());
        payload.put("conversationReasoningTokens", usage.getConversationReasoningTokens());
        payload.put("contextLength", usage.getContextLength());
        payload.put("contextUsagePercent", usage.getContextUsagePercent());
        payload.put("usageStatus", usage.getUsageStatus());
        payload.put("turnCreditUsage", creditUsageFromUsage(usage));
        payload.put("conversationCreditUsage", creditUsageTotalOnly(loadConversationTotalCredits(usage.getConversationId())));
        payload.put("creditUsageStatus", resolveCreditUsageStatus(usage.getUsageStatus()));
        payload.put("dashboardReportJson", usage.getDashboardReportJson());
        try {
            String event = "event: agent.context_usage\n"
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
            // The browser may have already closed the stream; persistence already succeeded.
        }
    }

    private Map<String, Long> toUsagePayload(HermesTokenUsage usage) {
        if (usage == null || !usage.hasAnyToken()) {
            return null;
        }
        Map<String, Long> payload = new LinkedHashMap<>();
        payload.put("inputTokens", defaultLong(usage.inputTokens()));
        payload.put("outputTokens", defaultLong(usage.outputTokens()));
        payload.put("totalTokens", defaultLong(usage.totalTokens()));
        payload.put("cacheReadTokens", defaultLong(usage.cacheReadTokens()));
        payload.put("cacheWriteTokens", defaultLong(usage.cacheWriteTokens()));
        payload.put("reasoningTokens", defaultLong(usage.reasoningTokens()));
        return payload;
    }

    private void writeDoneEvent(OutputStream outputStream) {
        try {
            outputStream.write("data: [DONE]\n\n".getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
            // The browser may have already closed the stream.
        }
    }

    private Map<Long, String> loadAgentInstanceNameMap(Collection<Long> agentInstanceIds) {
        if (agentInstanceIds == null || agentInstanceIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<Long> filteredIds = agentInstanceIds.stream()
            .filter(Objects::nonNull)
            .distinct()
            .toList();
        if (filteredIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return agentInstanceMapper.selectList(new LambdaQueryWrapper<AgentInstance>()
                .select(AgentInstance::getId, AgentInstance::getName)
                .in(AgentInstance::getId, filteredIds))
            .stream()
            .collect(java.util.stream.Collectors.toMap(AgentInstance::getId, AgentInstance::getName));
    }

    private AgentInstance getEnabledAgentInstance(Long agentInstanceId) {
        if (agentInstanceId == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例不能为空");
        }
        AgentInstance agentInstance = agentInstanceMapper.selectById(agentInstanceId);
        if (agentInstance == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent 实例不存在");
        }
        if (!Boolean.TRUE.equals(agentInstance.getEnabled())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "所选 Agent 实例已停用");
        }
        return agentInstance;
    }

    private String resolveConversationModel(String requestedModel, AgentInstance agentInstance) {
        String model = normalize(requestedModel);
        if (model == null) {
            model = normalize(agentInstance.getModelName());
        }
        if (model == null) {
            model = normalize(agentInstance.getDefaultModel());
        }
        return truncate(model, MAX_MODEL_LENGTH);
    }

    private AgentCreditUsageVO creditUsageFromMessage(AgentMessage message) {
        AgentCreditUsageVO vo = new AgentCreditUsageVO();
        vo.setInputCredits(defaultDecimal(message.getInputCredits()));
        vo.setOutputCredits(defaultDecimal(message.getOutputCredits()));
        vo.setCacheReadCredits(defaultDecimal(message.getCacheReadCredits()));
        vo.setCacheWriteCredits(defaultDecimal(message.getCacheWriteCredits()));
        vo.setTotalCredits(defaultDecimal(message.getTotalCredits()));
        return vo;
    }

    private AgentCreditUsageVO creditUsageFromUsage(AgentResponseUsage usage) {
        AgentCreditUsageVO vo = new AgentCreditUsageVO();
        if (usage == null) {
            vo.setInputCredits(BigDecimal.ZERO);
            vo.setOutputCredits(BigDecimal.ZERO);
            vo.setCacheReadCredits(BigDecimal.ZERO);
            vo.setCacheWriteCredits(BigDecimal.ZERO);
            vo.setTotalCredits(BigDecimal.ZERO);
            return vo;
        }
        vo.setInputCredits(defaultDecimal(usage.getInputCredits()));
        vo.setOutputCredits(defaultDecimal(usage.getOutputCredits()));
        vo.setCacheReadCredits(defaultDecimal(usage.getCacheReadCredits()));
        vo.setCacheWriteCredits(defaultDecimal(usage.getCacheWriteCredits()));
        vo.setTotalCredits(defaultDecimal(usage.getTotalCredits()));
        return vo;
    }

    private BigDecimal loadConversationTotalCredits(Long conversationId) {
        if (conversationId == null) {
            return BigDecimal.ZERO;
        }
        AgentConversation conversation = agentConversationMapper.selectById(conversationId);
        return conversation == null ? BigDecimal.ZERO : defaultDecimal(conversation.getTotalCredits());
    }

    private AgentCreditUsageVO creditUsageTotalOnly(BigDecimal totalCredits) {
        AgentCreditUsageVO vo = new AgentCreditUsageVO();
        vo.setInputCredits(BigDecimal.ZERO);
        vo.setOutputCredits(BigDecimal.ZERO);
        vo.setCacheReadCredits(BigDecimal.ZERO);
        vo.setCacheWriteCredits(BigDecimal.ZERO);
        vo.setTotalCredits(defaultDecimal(totalCredits));
        return vo;
    }

    private BigDecimal calculateCredit(Long tokens, BigDecimal ratePer1k) {
        return BigDecimal.valueOf(defaultLong(tokens))
            .multiply(ratePer1k == null ? BigDecimal.ZERO : ratePer1k)
            .divide(BigDecimal.valueOf(1000), 6, RoundingMode.HALF_UP);
    }

    private String resolveCreditUsageStatus(String usageStatus) {
        return USAGE_STATUS_COMPLETE.equals(usageStatus) ? USAGE_STATUS_COMPLETE : USAGE_STATUS_PARTIAL;
    }

    private String resolveRequiredModel(String requestedModel, AgentInstance agentInstance) {
        String model = resolveConversationModel(requestedModel, agentInstance);
        if (model == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请先选择模型，或为Agent实例配置默认模型");
        }
        return model;
    }

    private String resolveInstructions(String temporarySystemPrompt, AgentInstance agentInstance) {
        String temporary = normalize(temporarySystemPrompt);
        if (temporary != null) {
            return temporary;
        }
        return normalize(agentInstance.getSystemPrompt());
    }

    private String requireBaseUrl(AgentConnectionDTO dto) {
        if (dto == null || dto.getBaseUrl() == null || dto.getBaseUrl().isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Hermes API地址不能为空");
        }
        return dto.getBaseUrl().trim();
    }

    private String requireText(String value, String message) {
        String normalized = normalize(value);
        if (normalized == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, message);
        }
        return normalized;
    }

    private Long requireCurrentAdminUserId() {
        Long adminUserId = SecurityUtils.getCurrentUserId();
        if (adminUserId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        return adminUserId;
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

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    private String truncate(String value, int maxLength) {
        if (value == null || value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength);
    }

    private record UsageResolution(HermesTokenUsage usage, String source, String status) {
    }
}
