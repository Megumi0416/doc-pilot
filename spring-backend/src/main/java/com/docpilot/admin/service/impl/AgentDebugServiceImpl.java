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
import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentMessage;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.HermesAgentClient;
import com.docpilot.infra.agent.HermesAgentException;
import com.docpilot.infra.agent.HermesChatMessage;
import com.docpilot.infra.agent.HermesChatStreamRequest;
import com.docpilot.infra.agent.HermesModelOption;
import com.docpilot.infra.agent.HermesStreamCapture;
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
    private static final String DEFAULT_TITLE = "新会话";
    private static final int MAX_TITLE_LENGTH = 40;
    private static final int MAX_DB_TITLE_LENGTH = 128;
    private static final int MAX_MODEL_LENGTH = 128;

    private final AgentConversationMapper agentConversationMapper;
    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentMessageMapper agentMessageMapper;
    private final HermesAgentClient hermesAgentClient;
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
        List<AgentMessageVO> messages = listConversationMessages(conversation.getId()).stream()
            .map(this::toMessageVO)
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

        AgentConversation deletedConversation = new AgentConversation();
        deletedConversation.setIsDeleted(1);
        agentConversationMapper.update(deletedConversation, new LambdaUpdateWrapper<AgentConversation>()
            .eq(AgentConversation::getId, conversation.getId()));

        AgentMessage deletedMessage = new AgentMessage();
        deletedMessage.setIsDeleted(1);
        agentMessageMapper.update(deletedMessage, new LambdaUpdateWrapper<AgentMessage>()
            .eq(AgentMessage::getConversationId, conversation.getId())
            .eq(AgentMessage::getIsDeleted, 0));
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
        String decryptedApiKey = agentApiKeyCipher.decrypt(agentInstance.getApiKeyCipher());

        int userMessageOrder = nextMessageOrder(conversation.getId());
        AgentMessage userMessage = new AgentMessage();
        userMessage.setConversationId(conversation.getId());
        userMessage.setRole(ROLE_USER);
        userMessage.setContent(messageContent);
        userMessage.setAgentInstanceId(agentInstance.getId());
        userMessage.setAgentInstanceNameSnapshot(agentInstance.getName());
        userMessage.setMessageOrder(userMessageOrder);
        agentMessageMapper.insert(userMessage);
        refreshConversationAfterMessage(conversation, model, agentInstance.getId(), messageContent);

        List<HermesChatMessage> contextMessages = listConversationMessages(conversation.getId()).stream()
            .filter(message -> ROLE_USER.equals(message.getRole()) || ROLE_ASSISTANT.equals(message.getRole()))
            .filter(message -> normalize(message.getContent()) != null)
            .map(message -> new HermesChatMessage(message.getRole(), message.getContent()))
            .toList();

        HermesChatStreamRequest request = new HermesChatStreamRequest(
            agentInstance.getBaseUrl(),
            decryptedApiKey,
            model,
            contextMessages
        );
        return outputStream -> executeStream(
            conversation.getId(),
            userMessageOrder + 1,
            agentInstance.getId(),
            agentInstance.getName(),
            model,
            request,
            outputStream
        );
    }

    private void executeStream(
        Long conversationId,
        int assistantMessageOrder,
        Long agentInstanceId,
        String agentInstanceName,
        String model,
        HermesChatStreamRequest request,
        OutputStream outputStream
    ) {
        HermesStreamCapture capture = new HermesStreamCapture(objectMapper);
        String errorMessage = null;

        try {
            hermesAgentClient.streamChat(request, outputStream, capture);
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
        assistantMessage.setConversationId(conversationId);
        assistantMessage.setRole(ROLE_ASSISTANT);
        assistantMessage.setContent(resolveAssistantContent(capture));
        assistantMessage.setReasoningContent(blankToNull(capture.getReasoning()));
        assistantMessage.setToolCallsJson(serializeToolCalls(capture.getToolCalls()));
        assistantMessage.setAgentInstanceId(agentInstanceId);
        assistantMessage.setAgentInstanceNameSnapshot(agentInstanceName);
        assistantMessage.setModel(model);
        assistantMessage.setErrorMessage(errorMessage);
        assistantMessage.setMessageOrder(assistantMessageOrder);
        agentMessageMapper.insert(assistantMessage);

        AgentConversation conversation = agentConversationMapper.selectById(conversationId);
        if (conversation != null) {
            refreshConversationAfterMessage(conversation, model, agentInstanceId, null);
        }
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
        vo.setMessageCount(conversation.getMessageCount());
        vo.setLastMessageAt(conversation.getLastMessageAt());
        vo.setCreateTime(conversation.getCreateTime());
        vo.setUpdateTime(conversation.getUpdateTime());
        vo.setMessages(messages);
        return vo;
    }

    private AgentMessageVO toMessageVO(AgentMessage message) {
        AgentMessageVO vo = new AgentMessageVO();
        vo.setId(message.getId());
        vo.setRole(message.getRole());
        vo.setContent(message.getContent() == null ? "" : message.getContent());
        vo.setReasoningContent(message.getReasoningContent());
        vo.setToolCalls(parseToolCalls(message.getToolCallsJson()));
        vo.setAgentInstanceId(message.getAgentInstanceId());
        vo.setAgentInstanceNameSnapshot(message.getAgentInstanceNameSnapshot());
        vo.setModel(message.getModel());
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
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n"
                + "data: [DONE]\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
            // The browser may have already closed the stream; persistence still proceeds.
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
            model = normalize(agentInstance.getDefaultModel());
        }
        return truncate(model, MAX_MODEL_LENGTH);
    }

    private String resolveRequiredModel(String requestedModel, AgentInstance agentInstance) {
        String model = resolveConversationModel(requestedModel, agentInstance);
        if (model == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "请先选择模型，或为Agent实例配置默认模型");
        }
        return model;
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
}
