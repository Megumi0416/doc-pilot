package com.docpilot.web.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentConversationMapper;
import com.docpilot.domain.agent.mapper.AgentFileMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.mapper.AgentMessageMapper;
import com.docpilot.domain.agent.mapper.AgentResponseUsageMapper;
import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentFile;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentMessage;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import com.docpilot.domain.agent.service.AgentCreditCalculator;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.AgentWorkspacePathResolver;
import com.docpilot.infra.agent.HermesAgentClient;
import com.docpilot.infra.agent.HermesAgentException;
import com.docpilot.infra.agent.HermesChatMessage;
import com.docpilot.infra.agent.HermesResponseStreamRequest;
import com.docpilot.infra.agent.HermesStreamCapture;
import com.docpilot.infra.agent.HermesTokenUsage;
import com.docpilot.infra.agent.HermesToolCallSnapshot;
import com.docpilot.web.model.vo.chat.WebConversationDetailVO;
import com.docpilot.web.model.vo.chat.WebConversationSummaryVO;
import com.docpilot.web.model.vo.chat.WebCreditUsageVO;
import com.docpilot.web.model.vo.chat.WebMessageFileVO;
import com.docpilot.web.model.vo.chat.WebMessageVO;
import com.docpilot.web.model.vo.chat.WebToolCallVO;
import com.docpilot.web.security.WebSecurityUtils;
import com.docpilot.web.service.WebAgentCreditBillingService;
import com.docpilot.web.service.WebChatService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebChatServiceImpl implements WebChatService {

    private static final String OWNER_TYPE_WEB = "WEB";
    private static final String SCENE_WEB_WORKSPACE = "WEB_WORKSPACE";
    private static final String FILE_ROLE_UPLOAD = "UPLOAD";
    private static final String FILE_ROLE_OUTPUT = "OUTPUT";
    private static final String ROLE_USER = "user";
    private static final String ROLE_ASSISTANT = "assistant";
    private static final String API_MODE_RESPONSES = "RESPONSES";
    private static final String USAGE_SOURCE_STREAM_DIAGNOSTIC = "STREAM_DIAGNOSTIC";
    private static final String USAGE_STATUS_COMPLETE = "COMPLETE";
    private static final String USAGE_STATUS_PARTIAL = "PARTIAL";
    private static final String USAGE_STATUS_FAILED = "FAILED";
    private static final String BILLING_STATUS_PENDING = "PENDING";
    private static final String BILLING_STATUS_IGNORED = "IGNORED";
    private static final String BILLING_STATUS_BILLED = "BILLED";
    private static final String DEFAULT_TITLE = "新会话";
    private static final int MAX_DB_TITLE_LENGTH = 128;
    private static final ObjectMapper STATIC_OBJECT_MAPPER = new ObjectMapper();

    private final AgentConversationMapper agentConversationMapper;
    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentMessageMapper agentMessageMapper;
    private final AgentResponseUsageMapper agentResponseUsageMapper;
    private final AgentFileMapper agentFileMapper;
    private final HermesAgentClient hermesAgentClient;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final ObjectMapper objectMapper;
    private final AgentWorkspacePathResolver workspacePathResolver;
    private final WebAgentRuntimeSupport webAgentRuntimeSupport;
    private final WebAgentFileBlockParser webAgentFileBlockParser;
    private final WebAgentCreditBillingService webAgentCreditBillingService;

    @Override
    public List<WebConversationSummaryVO> listConversations() {
        Long userId = requireCurrentUserId();
        List<AgentConversation> conversations = agentConversationMapper.selectList(
            new LambdaQueryWrapper<AgentConversation>()
                .eq(AgentConversation::getOwnerType, OWNER_TYPE_WEB)
                .eq(AgentConversation::getOwnerId, userId)
                .eq(AgentConversation::getScene, SCENE_WEB_WORKSPACE)
                .orderByDesc(AgentConversation::getLastMessageAt)
        );
        return conversations.stream()
            .map(WebChatServiceImpl::toConversationSummaryVO)
            .toList();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public WebConversationSummaryVO createConversation(String title) {
        Long userId = requireCurrentUserId();
        AgentInstance agentInstance = getDefaultWebAgentInstance();

        AgentConversation conversation = new AgentConversation();
        conversation.setOwnerType(OWNER_TYPE_WEB);
        conversation.setOwnerId(userId);
        conversation.setScene(SCENE_WEB_WORKSPACE);
        conversation.setTitle(truncate(defaultIfBlank(title, DEFAULT_TITLE), MAX_DB_TITLE_LENGTH));
        conversation.setModel(resolveRequiredModel(agentInstance));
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
        initializeConversationRuntimeContext(conversation, agentInstance, userId);
        agentConversationMapper.updateById(conversation);
        return toConversationSummaryVO(conversation);
    }

    @Override
    public WebConversationDetailVO getConversationDetail(String conversationId) {
        Long userId = requireCurrentUserId();
        AgentConversation conversation = getOwnedConversation(Long.parseLong(conversationId), userId);
        List<AgentMessage> messageList = agentMessageMapper.selectList(
            new LambdaQueryWrapper<AgentMessage>()
                .eq(AgentMessage::getConversationId, conversation.getId())
                .orderByAsc(AgentMessage::getMessageOrder)
        );
        return toConversationDetailVO(conversation, messageList);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteConversation(String conversationId) {
        Long userId = requireCurrentUserId();
        AgentConversation conversation = getOwnedConversation(Long.parseLong(conversationId), userId);
        agentConversationMapper.deleteById(conversation.getId());
        agentMessageMapper.delete(new LambdaQueryWrapper<AgentMessage>()
            .eq(AgentMessage::getConversationId, conversation.getId()));
    }

    @Override
    public StreamingResponseBody streamChat(String conversationId, String message) {
        Long userId = requireCurrentUserId();
        AgentConversation conversation = getOwnedConversation(Long.parseLong(conversationId), userId);
        AgentInstance agentInstance = getConversationAgentInstance(conversation);
        ensureConversationRuntimeContext(conversation, agentInstance, userId);
        String runtimeInstructions = renderInstructions(conversation, agentInstance, userId);
        String messageContent = requireText(message, "消息不能为空");
        String resolvedModel = resolveRequiredModel(agentInstance);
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
        refreshConversationAfterMessage(conversation, resolvedModel, agentInstance.getId(), messageContent);

        HermesResponseStreamRequest request = buildStreamRequest(
            agentInstance,
            decryptedApiKey,
            resolvedModel,
            webAgentRuntimeSupport.buildRuntimeInput(messageContent, conversation.getWorkspacePath()),
            runtimeInstructions,
            previousResponseId,
            conversationHistory
        );
        return outputStream -> executeStream(
            conversation,
            userMessage.getId(),
            userMessageOrder + 1,
            agentInstance,
            resolvedModel,
            previousResponseId,
            request,
            outputStream
        );
    }

    static HermesResponseStreamRequest buildStreamRequest(
        AgentInstance agentInstance,
        String decryptedApiKey,
        String resolvedModel,
        String runtimeInput,
        String runtimeInstructions,
        String previousResponseId,
        List<HermesChatMessage> conversationHistory
    ) {
        return new HermesResponseStreamRequest(
            agentInstance.getBaseUrl(),
            decryptedApiKey,
            resolvedModel,
            runtimeInput,
            runtimeInstructions,
            previousResponseId,
            conversationHistory
        );
    }

    static AgentFile buildOutputFileRecord(
        Long conversationId,
        Long ownerId,
        Long sourceMessageId,
        WebAgentFileBlockParser.FileBlock fileBlock
    ) {
        AgentFile record = new AgentFile();
        record.setConversationId(conversationId);
        record.setOwnerType(OWNER_TYPE_WEB);
        record.setOwnerId(ownerId);
        record.setFileRole(FILE_ROLE_OUTPUT);
        record.setOriginalName(fileBlock.displayName());
        record.setStoredName(fileBlock.displayName());
        record.setRelativePath(fileBlock.filename());
        record.setSourceMessageId(sourceMessageId);
        return record;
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

        String assistantContent = resolveAssistantContent(capture);
        List<WebAgentFileBlockParser.FileBlock> fileBlocks = webAgentFileBlockParser.parse(assistantContent);
        AgentMessage assistantMessage = new AgentMessage();
        assistantMessage.setConversationId(conversationSnapshot.getId());
        assistantMessage.setRole(ROLE_ASSISTANT);
        assistantMessage.setContent(assistantContent);
        assistantMessage.setReasoningContent(blankToNull(capture.getReasoning()));
        assistantMessage.setToolCallsJson(serializeToolCalls(capture.getToolCalls()));
        assistantMessage.setFilesJson(serializeFileBlocks(fileBlocks));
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
        persistOutputFileRecords(conversationSnapshot, assistantMessage.getId(), fileBlocks);

        AgentConversation conversation = agentConversationMapper.selectById(conversationSnapshot.getId());
        String responseId = capture.getResponseId();
        if (conversation != null) {
            persistResponseUsage(
                conversation,
                userMessageId,
                assistantMessage,
                agentInstance,
                previousResponseId,
                capture,
                errorMessage
            );
        }

        // Fetch context window info from Hermes /api/responses/{id}/context endpoint
        if (responseId != null && !responseId.isBlank()) {
            enrichWithContextInfo(agentInstance, assistantMessage, conversation, responseId);
        }

        // Write SSE events for context usage and DONE
        writeContextUsageEvent(outputStream, assistantMessage, conversation);
        writeDoneEvent(outputStream);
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
        AgentResponseUsage usageRecord = buildUsageRecord(
            conversation,
            userMessageId,
            assistantMessage,
            agentInstance,
            previousResponseId,
            capture.getResponseUsage(),
            capture.getResponseStatus(),
            streamErrorMessage,
            capture.getRawResponseUsageJson()
        );
        usageRecord.setContextLength(extractContextLength(capture));
        usageRecord.setContextUsagePercent(extractContextUsagePercent(capture));
        upsertUsageRecord(usageRecord);
        applyUsageToAssistantMessage(assistantMessage, usageRecord);
        agentMessageMapper.updateById(assistantMessage);
        applyUsageToConversation(conversation, usageRecord);
        agentConversationMapper.updateById(conversation);
        webAgentCreditBillingService.billCompleteUsage(usageRecord);
        return usageRecord;
    }

    static AgentResponseUsage buildUsageRecord(
        AgentConversation conversation,
        Long userMessageId,
        AgentMessage assistantMessage,
        AgentInstance agentInstance,
        String previousResponseId,
        HermesTokenUsage streamUsage,
        String responseStatus,
        String streamErrorMessage,
        String rawResponseUsageJson
    ) {
        String resolvedResponseStatus = resolveResponseStatus(responseStatus, streamErrorMessage);
        boolean hasTokenUsage = hasAnyPositiveToken(streamUsage);
        boolean streamFailed = streamErrorMessage != null && !isHermesTerminalStatus(resolvedResponseStatus);
        HermesTokenUsage usage = streamUsage == null
            ? new HermesTokenUsage(0L, 0L, 0L, 0L, 0L, 0L)
            : fillMissingTotals(streamUsage);
        String usageStatus = resolveUsageStatus(resolvedResponseStatus, hasTokenUsage, streamFailed);
        boolean complete = USAGE_STATUS_COMPLETE.equals(usageStatus);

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
        record.setResponseId(blankToNull(assistantMessage.getResponseId()));
        record.setPreviousResponseId(previousResponseId);
        record.setResponseStatus(resolvedResponseStatus);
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
        record.setUsageSource(USAGE_SOURCE_STREAM_DIAGNOSTIC);
        record.setUsageStatus(usageStatus);
        record.setRawStreamResponseUsageJson(blankToNull(rawResponseUsageJson));
        record.setBillingUsageJson(serializeUsage(usage));
        record.setBillingStatus(complete ? BILLING_STATUS_PENDING : BILLING_STATUS_IGNORED);
        applyCreditSnapshot(record, agentInstance);
        return record;
    }

    private static HermesTokenUsage fillMissingTotals(HermesTokenUsage usage) {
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

    private static String resolveResponseStatus(String responseStatus, String streamErrorMessage) {
        String status = normalize(responseStatus);
        if (status != null) {
            return status;
        }
        return streamErrorMessage == null ? "completed" : "failed";
    }

    private static String resolveUsageStatus(String responseStatus, boolean hasTokenUsage, boolean streamFailed) {
        if (streamFailed) {
            return USAGE_STATUS_FAILED;
        }
        return hasTokenUsage && "completed".equalsIgnoreCase(responseStatus) ? USAGE_STATUS_COMPLETE : USAGE_STATUS_PARTIAL;
    }

    private static boolean isHermesTerminalStatus(String responseStatus) {
        if (responseStatus == null) {
            return false;
        }
        String normalized = responseStatus.trim().toLowerCase();
        return "completed".equals(normalized)
            || "incomplete".equals(normalized)
            || "cancelled".equals(normalized);
    }

    private static boolean hasAnyPositiveToken(HermesTokenUsage usage) {
        if (usage == null) {
            return false;
        }
        return isPositive(usage.inputTokens())
            || isPositive(usage.outputTokens())
            || isPositive(usage.totalTokens())
            || isPositive(usage.cacheReadTokens())
            || isPositive(usage.cacheWriteTokens())
            || isPositive(usage.reasoningTokens());
    }

    private static boolean isPositive(Long value) {
        return value != null && value > 0;
    }

    private static void applyCreditSnapshot(AgentResponseUsage record, AgentInstance agentInstance) {
        BigDecimal inputRate = agentInstance == null ? null : agentInstance.getInputCreditPer1kTokens();
        BigDecimal outputRate = agentInstance == null ? null : agentInstance.getOutputCreditPer1kTokens();
        BigDecimal cacheReadRate = agentInstance == null ? null : agentInstance.getCacheReadCreditPer1kTokens();
        BigDecimal cacheWriteRate = agentInstance == null ? null : agentInstance.getCacheWriteCreditPer1kTokens();
        record.setInputRatePer1kTokens(inputRate);
        record.setOutputRatePer1kTokens(outputRate);
        record.setCacheReadRatePer1kTokens(cacheReadRate);
        record.setCacheWriteRatePer1kTokens(cacheWriteRate);

        BigDecimal inputCredits = AgentCreditCalculator.calculate(record.getInputTokens(), inputRate);
        BigDecimal outputCredits = AgentCreditCalculator.calculate(record.getOutputTokens(), outputRate);
        BigDecimal cacheReadCredits = AgentCreditCalculator.calculate(record.getCacheReadTokens(), cacheReadRate);
        BigDecimal cacheWriteCredits = AgentCreditCalculator.calculate(record.getCacheWriteTokens(), cacheWriteRate);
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
        if (BILLING_STATUS_BILLED.equals(existing.getBillingStatus())) {
            record.setBillingStatus(existing.getBillingStatus());
            record.setBilledAt(existing.getBilledAt());
        }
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
        message.setResponseStatus(usage.getResponseStatus());
        message.setInputCredits(defaultDecimal(usage.getInputCredits()));
        message.setOutputCredits(defaultDecimal(usage.getOutputCredits()));
        message.setCacheReadCredits(defaultDecimal(usage.getCacheReadCredits()));
        message.setCacheWriteCredits(defaultDecimal(usage.getCacheWriteCredits()));
        message.setTotalCredits(defaultDecimal(usage.getTotalCredits()));
    }

    private void applyUsageToConversation(AgentConversation conversation, AgentResponseUsage usage) {
        conversation.setApiMode(API_MODE_RESPONSES);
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

    private static String serializeUsage(HermesTokenUsage usage) {
        if (usage == null) {
            return null;
        }
        return "{"
            + "\"input_tokens\":" + defaultLong(usage.inputTokens()) + ","
            + "\"output_tokens\":" + defaultLong(usage.outputTokens()) + ","
            + "\"total_tokens\":" + defaultLong(usage.totalTokens()) + ","
            + "\"cache_read_tokens\":" + defaultLong(usage.cacheReadTokens()) + ","
            + "\"cache_write_tokens\":" + defaultLong(usage.cacheWriteTokens()) + ","
            + "\"reasoning_tokens\":" + defaultLong(usage.reasoningTokens())
            + "}";
    }

    private void persistOutputFileRecords(
        AgentConversation conversationSnapshot,
        Long assistantMessageId,
        List<WebAgentFileBlockParser.FileBlock> fileBlocks
    ) {
        if (fileBlocks == null || fileBlocks.isEmpty()) {
            return;
        }
        for (WebAgentFileBlockParser.FileBlock fileBlock : fileBlocks) {
            if (outputFileExists(conversationSnapshot.getId(), fileBlock.filename())) {
                continue;
            }
            agentFileMapper.insert(buildOutputFileRecord(
                conversationSnapshot.getId(),
                conversationSnapshot.getOwnerId(),
                assistantMessageId,
                fileBlock
            ));
        }
    }

    private boolean outputFileExists(Long conversationId, String relativePath) {
        return agentFileMapper.selectCount(new LambdaQueryWrapper<AgentFile>()
            .eq(AgentFile::getConversationId, conversationId)
            .eq(AgentFile::getFileRole, FILE_ROLE_OUTPUT)
            .eq(AgentFile::getRelativePath, relativePath)) > 0;
    }

    // ========== Helper Methods ==========

    private Long requireCurrentUserId() {
        Long userId = WebSecurityUtils.getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "请先登录");
        }
        return userId;
    }

    private AgentInstance getDefaultWebAgentInstance() {
        AgentInstance instance = agentInstanceMapper.selectOne(new LambdaQueryWrapper<AgentInstance>()
            .eq(AgentInstance::getEnabled, Boolean.TRUE)
            .eq(AgentInstance::getWebEnabled, Boolean.TRUE)
            .orderByDesc(AgentInstance::getWebDefault)
            .orderByAsc(AgentInstance::getSortOrder)
            .orderByAsc(AgentInstance::getId)
            .last("limit 1"));
        if (instance == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "当前文档助手暂不可用，请稍后再试");
        }
        return instance;
    }

    private AgentInstance getConversationAgentInstance(AgentConversation conversation) {
        if (conversation.getAgentInstanceId() == null) {
            return getDefaultWebAgentInstance();
        }
        AgentInstance instance = agentInstanceMapper.selectById(conversation.getAgentInstanceId());
        if (instance == null || !Boolean.TRUE.equals(instance.getEnabled()) || !Boolean.TRUE.equals(instance.getWebEnabled())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "当前会话使用的文档助手暂不可用，请稍后再试");
        }
        return instance;
    }

    private AgentConversation getOwnedConversation(Long id, Long userId) {
        AgentConversation conversation = agentConversationMapper.selectById(id);
        if (conversation == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在");
        }
        if (!OWNER_TYPE_WEB.equals(conversation.getOwnerType()) || !userId.equals(conversation.getOwnerId())) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "无权访问该会话");
        }
        if (!SCENE_WEB_WORKSPACE.equals(conversation.getScene())) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在");
        }
        return conversation;
    }

    private void initializeConversationRuntimeContext(
        AgentConversation conversation,
        AgentInstance agentInstance,
        Long userId
    ) {
        String workspacePath = workspacePathResolver.buildWebConversationWorkspacePath(
            agentInstance.getWorkspacePath(),
            userId,
            conversation.getId()
        );
        conversation.setWorkspacePath(workspacePath);
        conversation.setSystemPromptSnapshot(renderInstructions(conversation, agentInstance, userId));
    }

    private void ensureConversationRuntimeContext(
        AgentConversation conversation,
        AgentInstance agentInstance,
        Long userId
    ) {
        boolean changed = false;
        if (normalize(conversation.getWorkspacePath()) == null) {
            conversation.setWorkspacePath(workspacePathResolver.buildWebConversationWorkspacePath(
                agentInstance.getWorkspacePath(),
                userId,
                conversation.getId()
            ));
            changed = true;
        }
        String nextInstructions = renderInstructions(conversation, agentInstance, userId);
        if (normalize(conversation.getSystemPromptSnapshot()) == null) {
            conversation.setSystemPromptSnapshot(nextInstructions);
            changed = true;
        }
        if (changed) {
            agentConversationMapper.updateById(conversation);
        }
    }

    private String renderInstructions(
        AgentConversation conversation,
        AgentInstance agentInstance,
        Long userId
    ) {
        return webAgentRuntimeSupport.renderInstructions(new WebAgentRuntimeSupport.InstructionContext(
            agentInstance.getSystemPrompt(),
            userId,
            currentUsername(),
            currentUsername(),
            conversation.getId(),
            agentInstance.getName(),
            conversation.getWorkspacePath(),
            LocalDate.now(),
            listUploadedRelativePaths(conversation.getId()),
            null
        ));
    }

    private List<String> listUploadedRelativePaths(Long conversationId) {
        if (conversationId == null) {
            return Collections.emptyList();
        }
        return agentFileMapper.selectList(new LambdaQueryWrapper<AgentFile>()
                .eq(AgentFile::getConversationId, conversationId)
                .eq(AgentFile::getFileRole, FILE_ROLE_UPLOAD)
                .orderByAsc(AgentFile::getCreateTime))
            .stream()
            .map(AgentFile::getRelativePath)
            .filter(path -> path != null && !path.isBlank())
            .toList();
    }

    private String currentUsername() {
        var currentUser = WebSecurityUtils.getCurrentUser();
        return currentUser == null ? "web-user" : currentUser.getUsername();
    }

    private String requireText(String value, String message) {
        String normalized = normalize(value);
        if (normalized == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, message);
        }
        return normalized;
    }

    private static String normalize(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String blankToNull(String value) {
        String normalized = normalize(value);
        return normalized == null ? null : normalized;
    }

    private String defaultIfBlank(String value, String fallback) {
        String normalized = normalize(value);
        return normalized == null ? fallback : normalized;
    }

    private String resolveConversationModel(AgentInstance instance) {
        String resolved = normalize(instance.getDefaultModel());
        if (resolved != null) return resolved;
        return normalize(instance.getModelName());
    }

    private String resolveRequiredModel(AgentInstance instance) {
        String resolved = resolveConversationModel(instance);
        if (resolved == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文档助手默认模型未配置，请联系管理员");
        }
        return resolved;
    }

    private void refreshConversationAfterMessage(AgentConversation conversation, String model, Long agentInstanceId, String content) {
        conversation.setModel(model);
        conversation.setAgentInstanceId(agentInstanceId);
        if (DEFAULT_TITLE.equals(conversation.getTitle()) || conversation.getTitle() == null || conversation.getTitle().isBlank()) {
            conversation.setTitle(truncate(content, MAX_DB_TITLE_LENGTH));
        }
        conversation.setLastMessageAt(LocalDateTime.now());
        Integer currentCount = conversation.getMessageCount();
        conversation.setMessageCount(currentCount == null ? 1 : currentCount + 1);
        agentConversationMapper.updateById(conversation);
    }

    private List<HermesChatMessage> buildResponsesConversationHistory(Long conversationId) {
        List<AgentMessage> messages = agentMessageMapper.selectList(
            new LambdaQueryWrapper<AgentMessage>()
                .eq(AgentMessage::getConversationId, conversationId)
                .orderByAsc(AgentMessage::getMessageOrder)
        );
        List<HermesChatMessage> history = new ArrayList<>();
        for (AgentMessage msg : messages) {
            if (msg.getContent() != null && !msg.getContent().isBlank()) {
                history.add(new HermesChatMessage(msg.getRole(), msg.getContent()));
            }
        }
        return history;
    }

    private int nextMessageOrder(Long conversationId) {
        Integer maxOrder = agentMessageMapper.selectList(
            new LambdaQueryWrapper<AgentMessage>()
                .select(AgentMessage::getMessageOrder)
                .eq(AgentMessage::getConversationId, conversationId)
                .last("limit 1")
        ).stream()
            .map(AgentMessage::getMessageOrder)
            .filter(Objects::nonNull)
            .max(Integer::compareTo)
            .orElse(0);
        return maxOrder + 1;
    }

    private String resolveAssistantContent(HermesStreamCapture capture) {
        String content = capture.getContent();
        if (content != null && !content.isBlank()) {
            return content;
        }
        return "Agent 返回了空响应";
    }

    private String serializeToolCalls(List<HermesToolCallSnapshot> toolCalls) {
        if (toolCalls == null || toolCalls.isEmpty()) return null;
        try {
            return objectMapper.writeValueAsString(toolCalls);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private static Long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

    private static Long safeAdd(Long existing, Long delta) {
        return defaultLong(existing) + delta;
    }

    private static BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private Long extractContextLength(HermesStreamCapture capture) {
        String raw = capture.getRawResponseUsageJson();
        if (raw == null) return null;
        try {
            JsonNode node = objectMapper.readTree(raw);
            Long contextWindow = longOrNull(node.get("context_window"));
            if (contextWindow != null) return contextWindow;
            Long contextLength = longOrNull(node.get("context_length"));
            if (contextLength != null) return contextLength;
            Long total = longOrNull(node.get("total_tokens"));
            return total;
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private BigDecimal extractContextUsagePercent(HermesStreamCapture capture) {
        String raw = capture.getRawResponseUsageJson();
        if (raw == null) return null;
        try {
            JsonNode node = objectMapper.readTree(raw);
            Long contextUsed = longOrNull(node.get("context_used"));
            Long contextWindow = longOrNull(node.get("context_window"));
            if (contextUsed != null && contextWindow != null && contextWindow > 0) {
                return BigDecimal.valueOf(contextUsed)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(contextWindow), 4, RoundingMode.HALF_UP);
            }
            // Also try context_usage_percent / context_usage_pct if directly provided
            BigDecimal pct = decimalOrNull(node.get("context_usage_percent"));
            if (pct != null) return pct;
            pct = decimalOrNull(node.get("context_usage_pct"));
            if (pct != null) return pct;
            return null;
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private Long longOrNull(JsonNode node) {
        if (node == null || node.isNull()) return null;
        if (node.canConvertToLong()) return node.asLong();
        try { return Long.parseLong(node.asText()); } catch (NumberFormatException e) { return null; }
    }

    private BigDecimal decimalOrNull(JsonNode node) {
        if (node == null || node.isNull()) return null;
        try { return new BigDecimal(node.asText()); } catch (NumberFormatException e) { return null; }
    }

    private void writeErrorEvent(OutputStream outputStream, String message) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("error", message);
            String event = "event: agent.error\n"
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
        }
    }

    private void writeDoneEvent(OutputStream outputStream) {
        try {
            outputStream.write("data: [DONE]\n\n".getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
        }
    }

    private void writeContextUsageEvent(OutputStream outputStream, AgentMessage message, AgentConversation conversation) {
        try {
            Map<String, Object> payload = buildContextUsagePayload(message, conversation);
            String event = "event: agent.context_usage\n"
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
        }
    }

    static Map<String, Object> buildContextUsagePayload(AgentMessage message, AgentConversation conversation) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messageId", message.getId());
        payload.put("responseId", message.getResponseId());
        payload.put("inputTokens", message.getInputTokens());
        payload.put("outputTokens", message.getOutputTokens());
        payload.put("totalTokens", message.getTotalTokens());
        payload.put("cacheReadTokens", message.getCacheReadTokens());
        payload.put("cacheWriteTokens", message.getCacheWriteTokens());
        payload.put("reasoningTokens", message.getReasoningTokens());
        payload.put("contextLength", message.getContextLength());
        payload.put("contextUsagePercent", message.getContextUsagePercent());
        payload.put("usageStatus", message.getUsageStatus());
        payload.put("turnCreditUsage", toCreditUsageVO(message));
        payload.put("conversationCreditUsage", toConversationCreditUsageVO(conversation));
        payload.put("creditUsageStatus", resolveCreditUsageStatus(message));
        return payload;
    }

    /**
     * 调用 Hermes /api/responses/{id}/context 端点，获取上下文窗口详情并更新消息。
     */
    private void enrichWithContextInfo(AgentInstance agentInstance, AgentMessage message,
                                       AgentConversation conversation, String responseId) {
        try {
            String baseUrl = agentInstance.getBaseUrl();
            String apiKey = agentApiKeyCipher.decrypt(agentInstance.getApiKeyCipher());
            String normalizedUrl = normalize(baseUrl);
            log.info("[Context] baseUrl={}, normalizedUrl={}, responseId={}", baseUrl, normalizedUrl, responseId);
            if (normalizedUrl == null) return;

            String uri = normalizedUrl + "/api/responses/" + java.net.URLEncoder.encode(responseId, StandardCharsets.UTF_8) + "/context";
            log.info("[Context] Request URI: {}", uri);
            java.net.URI requestUri = new java.net.URI(uri);

            String authValue = "Bearer " + (apiKey.startsWith("Bearer ") ? apiKey.substring(7).trim() : apiKey.trim());
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder(requestUri)
                .header("Accept", "application/json")
                .header("Authorization", authValue)
                .timeout(java.time.Duration.ofSeconds(10))
                .GET()
                .build();

            java.net.http.HttpResponse<String> response = java.net.http.HttpClient.newBuilder()
                .connectTimeout(java.time.Duration.ofSeconds(5))
                .build()
                .send(request, java.net.http.HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

            log.info("[Context] Response status: {}, body: {}", response.statusCode(), response.body());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("[Context] Non-2xx status: {}", response.statusCode());
                return;
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode usageNode = root.path("usage");
            JsonNode turnUsage = usageNode.path("turn");
            JsonNode ctxWindow = root.path("context_window");

            log.info("[Context] usageNode={}, ctxWindow={}", usageNode.isEmpty() ? "empty" : usageNode,
                ctxWindow.isEmpty() ? "empty" : ctxWindow);

            Long contextWindow = longOrNull(turnUsage.path("context_window"));
            if (contextWindow == null) contextWindow = longOrNull(ctxWindow.path("total"));
            Long contextUsed = longOrNull(turnUsage.path("context_used"));
            if (contextUsed == null) contextUsed = longOrNull(ctxWindow.path("used"));
            BigDecimal contextUsagePct = decimalOrNull(turnUsage.path("context_usage_pct"));
            if (contextUsagePct == null) contextUsagePct = decimalOrNull(ctxWindow.path("usage_pct"));

            log.info("[Context] contextWindow={}, contextUsed={}, contextUsagePct={}",
                contextWindow, contextUsed, contextUsagePct);

            if (contextWindow != null || contextUsed != null) {
                message.setContextLength(contextWindow);
                if (contextUsagePct != null) {
                    message.setContextUsagePercent(contextUsagePct);
                }
                agentMessageMapper.updateById(message);
                log.info("[Context] Updated message: contextLength={}, contextUsagePercent={}",
                    contextWindow, contextUsagePct);
            }
        } catch (Exception e) {
            log.error("[Context] Failed to enrich context info: {}", e.getMessage(), e);
        }
    }

    private String truncate(String value, int maxLength) {
        if (value == null) return null;
        return value.length() > maxLength ? value.substring(0, maxLength) : value;
    }

    // ========== VO Mapping ==========

    static WebConversationSummaryVO toConversationSummaryVO(AgentConversation c) {
        WebConversationSummaryVO vo = new WebConversationSummaryVO();
        vo.setId(c.getId());
        vo.setTitle(c.getTitle());
        vo.setModel(c.getModel());
        vo.setApiMode(c.getApiMode());
        vo.setLatestResponseId(c.getLatestResponseId());
        vo.setTotalInputTokens(c.getTotalInputTokens());
        vo.setTotalOutputTokens(c.getTotalOutputTokens());
        vo.setTotalTokens(c.getTotalTokens());
        vo.setTotalCreditUsage(toConversationCreditUsageVO(c));
        vo.setTotalCredits(defaultDecimal(c.getTotalCredits()));
        vo.setMessageCount(c.getMessageCount());
        vo.setLastMessageAt(c.getLastMessageAt());
        vo.setCreateTime(c.getCreateTime());
        return vo;
    }

    static WebConversationDetailVO toConversationDetailVO(AgentConversation c, List<AgentMessage> messages) {
        WebConversationDetailVO vo = new WebConversationDetailVO();
        vo.setId(c.getId());
        vo.setTitle(c.getTitle());
        vo.setModel(c.getModel());
        vo.setApiMode(c.getApiMode());
        vo.setLatestResponseId(c.getLatestResponseId());
        vo.setTotalInputTokens(c.getTotalInputTokens());
        vo.setTotalOutputTokens(c.getTotalOutputTokens());
        vo.setTotalTokens(c.getTotalTokens());
        vo.setTotalCreditUsage(toConversationCreditUsageVO(c));
        vo.setTotalCredits(defaultDecimal(c.getTotalCredits()));
        BigDecimal runningTotalCredits = BigDecimal.ZERO;
        List<WebMessageVO> messageVOs = new ArrayList<>();
        for (AgentMessage message : messages) {
            if (USAGE_STATUS_COMPLETE.equals(message.getUsageStatus())) {
                runningTotalCredits = runningTotalCredits.add(defaultDecimal(message.getTotalCredits()));
            }
            WebMessageVO messageVO = toMessageVO(message, runningTotalCredits);
            messageVOs.add(messageVO);
        }
        vo.setMessages(messageVOs);
        vo.setCreateTime(c.getCreateTime());
        return vo;
    }

    static WebMessageVO toMessageVO(AgentMessage m) {
        return toMessageVO(m, null);
    }

    private static WebMessageVO toMessageVO(AgentMessage m, BigDecimal conversationTotalCredits) {
        WebMessageVO vo = new WebMessageVO();
        vo.setId(m.getId());
        vo.setRole(m.getRole());
        vo.setContent(m.getContent());
        vo.setReasoningContent(m.getReasoningContent());
        vo.setModel(m.getModel());
        vo.setApiMode(m.getApiMode());
        vo.setResponseId(m.getResponseId());
        vo.setPreviousResponseId(m.getPreviousResponseId());
        vo.setResponseStatus(m.getResponseStatus());
        vo.setInputTokens(m.getInputTokens());
        vo.setOutputTokens(m.getOutputTokens());
        vo.setTotalTokens(m.getTotalTokens());
        vo.setCacheReadTokens(m.getCacheReadTokens());
        vo.setCacheWriteTokens(m.getCacheWriteTokens());
        vo.setReasoningTokens(m.getReasoningTokens());
        vo.setContextLength(m.getContextLength());
        vo.setContextUsagePercent(m.getContextUsagePercent());
        vo.setUsageStatus(m.getUsageStatus());
        vo.setTurnCreditUsage(toCreditUsageVO(m));
        vo.setConversationCreditUsage(conversationTotalCredits == null ? null : toTotalOnlyCreditUsageVO(conversationTotalCredits));
        vo.setCreditUsageStatus(resolveCreditUsageStatus(m));
        vo.setErrorMessage(m.getErrorMessage());
        vo.setCreateTime(m.getCreateTime());
        vo.setToolCalls(parseToolCalls(m.getToolCallsJson()));
        vo.setFiles(parseFileBlocks(m.getFilesJson()));
        return vo;
    }

    static WebCreditUsageVO toCreditUsageVO(AgentMessage m) {
        WebCreditUsageVO vo = new WebCreditUsageVO();
        vo.setInputCredits(defaultDecimal(m.getInputCredits()));
        vo.setOutputCredits(defaultDecimal(m.getOutputCredits()));
        vo.setCacheReadCredits(defaultDecimal(m.getCacheReadCredits()));
        vo.setCacheWriteCredits(defaultDecimal(m.getCacheWriteCredits()));
        vo.setTotalCredits(defaultDecimal(m.getTotalCredits()));
        return vo;
    }

    static WebCreditUsageVO toConversationCreditUsageVO(AgentConversation c) {
        if (c == null) {
            return toTotalOnlyCreditUsageVO(BigDecimal.ZERO);
        }
        return toTotalOnlyCreditUsageVO(defaultDecimal(c.getTotalCredits()));
    }

    static String resolveCreditUsageStatus(AgentMessage m) {
        if (m == null) {
            return null;
        }
        if (USAGE_STATUS_COMPLETE.equals(m.getUsageStatus())) {
            return USAGE_STATUS_COMPLETE;
        }
        return hasAnyUsageOrCredit(m) ? USAGE_STATUS_PARTIAL : null;
    }

    private static boolean hasAnyUsageOrCredit(AgentMessage m) {
        return isPositive(m.getInputTokens())
            || isPositive(m.getOutputTokens())
            || isPositive(m.getTotalTokens())
            || isPositive(m.getCacheReadTokens())
            || isPositive(m.getCacheWriteTokens())
            || isPositive(m.getReasoningTokens())
            || hasAnyPositiveCredit(m);
    }

    private static boolean hasAnyPositiveCredit(AgentMessage m) {
        return isPositive(m.getInputCredits())
            || isPositive(m.getOutputCredits())
            || isPositive(m.getCacheReadCredits())
            || isPositive(m.getCacheWriteCredits())
            || isPositive(m.getTotalCredits());
    }

    private static boolean isPositive(BigDecimal value) {
        return value != null && value.signum() > 0;
    }

    private static WebCreditUsageVO toTotalOnlyCreditUsageVO(BigDecimal totalCredits) {
        WebCreditUsageVO vo = new WebCreditUsageVO();
        vo.setInputCredits(BigDecimal.ZERO);
        vo.setOutputCredits(BigDecimal.ZERO);
        vo.setCacheReadCredits(BigDecimal.ZERO);
        vo.setCacheWriteCredits(BigDecimal.ZERO);
        vo.setTotalCredits(defaultDecimal(totalCredits));
        return vo;
    }

    private String serializeFileBlocks(List<WebAgentFileBlockParser.FileBlock> fileBlocks) {
        if (fileBlocks == null || fileBlocks.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(fileBlocks);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private static List<WebMessageFileVO> parseFileBlocks(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            List<WebAgentFileBlockParser.FileBlock> blocks = STATIC_OBJECT_MAPPER.readValue(json,
                new com.fasterxml.jackson.core.type.TypeReference<List<WebAgentFileBlockParser.FileBlock>>() {});
            return blocks.stream().map(WebChatServiceImpl::toMessageFileVO).toList();
        } catch (JsonProcessingException e) {
            return Collections.emptyList();
        }
    }

    private static WebMessageFileVO toMessageFileVO(WebAgentFileBlockParser.FileBlock block) {
        WebMessageFileVO vo = new WebMessageFileVO();
        vo.setFilename(block.filename());
        vo.setDisplayName(block.displayName());
        return vo;
    }

    private static List<WebToolCallVO> parseToolCalls(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            List<HermesToolCallSnapshot> snapshots = STATIC_OBJECT_MAPPER.readValue(json,
                new com.fasterxml.jackson.core.type.TypeReference<List<HermesToolCallSnapshot>>() {});
            return snapshots.stream().map(WebChatServiceImpl::toToolCallVO).toList();
        } catch (JsonProcessingException e) {
            return Collections.emptyList();
        }
    }

    private static WebToolCallVO toToolCallVO(HermesToolCallSnapshot s) {
        WebToolCallVO vo = new WebToolCallVO();
        vo.setAnchorOffset(s.getAnchorOffset());
        vo.setId(s.getId());
        vo.setName(s.getName());
        vo.setPreview(s.getPreview());
        vo.setArgumentsText(s.getArgumentsText());
        vo.setCreatedAt(s.getCreatedAt());
        vo.setUpdatedAt(s.getUpdatedAt());
        vo.setSource(s.getSource());
        vo.setStatus(s.getStatus());
        vo.setStreamIndex(s.getStreamIndex());
        return vo;
    }
}
