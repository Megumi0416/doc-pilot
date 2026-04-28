package com.docpilot.admin.service.impl;

import com.docpilot.admin.model.dto.llm.LlmPlaygroundMessageDTO;
import com.docpilot.admin.model.dto.llm.LlmPlaygroundStreamDTO;
import com.docpilot.admin.service.LlmPlaygroundService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.llm.mapper.LlmModelConfigMapper;
import com.docpilot.domain.llm.model.entity.LlmModelConfig;
import com.docpilot.infra.llm.LlmApiKeyCipher;
import com.docpilot.infra.llm.LlmChatClient;
import com.docpilot.infra.llm.LlmChatMessage;
import com.docpilot.infra.llm.LlmChatStreamRequest;
import com.docpilot.infra.llm.LlmClientException;
import com.docpilot.infra.llm.LlmProtocolType;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class LlmPlaygroundServiceImpl implements LlmPlaygroundService {

    private final LlmModelConfigMapper llmModelConfigMapper;
    private final LlmApiKeyCipher llmApiKeyCipher;
    private final LlmChatClient llmChatClient;
    private final ObjectMapper objectMapper;

    @Override
    public StreamingResponseBody streamChat(LlmPlaygroundStreamDTO dto) {
        if (dto == null || dto.getModelConfigId() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型配置ID不能为空");
        }
        LlmModelConfig modelConfig = getEnabledModelConfig(dto.getModelConfigId());
        String apiKey = llmApiKeyCipher.decrypt(modelConfig.getApiKeyCipher());
        LlmProtocolType protocolType = parseProtocolType(modelConfig.getProtocolType());
        List<LlmChatMessage> messages = normalizeMessages(dto.getMessages());
        if (messages.isEmpty()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "消息列表不能为空");
        }

        LlmChatStreamRequest request = new LlmChatStreamRequest(
            modelConfig.getBaseUrl(),
            apiKey,
            modelConfig.getModelName(),
            normalize(dto.getSystemPrompt()),
            normalizeTemperature(dto.getTemperature()),
            protocolType,
            messages
        );

        return outputStream -> executeStream(request, outputStream);
    }

    private void executeStream(LlmChatStreamRequest request, OutputStream outputStream) {
        try {
            llmChatClient.streamChat(request, outputStream);
        } catch (LlmClientException e) {
            writeErrorEvent(outputStream, e.getMessage());
        } catch (Exception e) {
            writeErrorEvent(outputStream, "模型 Playground 流式请求失败");
        }
    }

    private void writeErrorEvent(OutputStream outputStream, String message) {
        Map<String, String> payload = new LinkedHashMap<>();
        payload.put("message", message == null || message.isBlank() ? "模型请求失败" : message);
        try {
            String event = "event: llm.error\n"
                + "data: " + objectMapper.writeValueAsString(payload) + "\n\n"
                + "data: [DONE]\n\n";
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException ignored) {
            // Client may already have disconnected.
        }
    }

    private LlmModelConfig getEnabledModelConfig(Long id) {
        LlmModelConfig modelConfig = llmModelConfigMapper.selectById(id);
        if (modelConfig == null || modelConfig.getIsDeleted() != null && modelConfig.getIsDeleted() == 1) {
            throw new BusinessException(ResultCode.NOT_FOUND, "模型配置不存在");
        }
        if (!Boolean.TRUE.equals(modelConfig.getEnabled())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "所选模型配置已停用");
        }
        return modelConfig;
    }

    private LlmProtocolType parseProtocolType(String protocolType) {
        try {
            return LlmProtocolType.valueOf(protocolType);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "模型协议类型不正确");
        }
    }

    private List<LlmChatMessage> normalizeMessages(List<LlmPlaygroundMessageDTO> messages) {
        if (messages == null || messages.isEmpty()) {
            return List.of();
        }
        return messages.stream()
            .map(message -> new LlmChatMessage(
                normalizeRole(message.getRole()),
                requireText(message.getContent(), "消息内容不能为空")
            ))
            .toList();
    }

    private String normalizeRole(String role) {
        String normalized = requireText(role, "消息角色不能为空").toLowerCase();
        return switch (normalized) {
            case "system", "user", "assistant" -> normalized;
            default -> throw new BusinessException(ResultCode.PARAM_ERROR, "消息角色不正确");
        };
    }

    private Double normalizeTemperature(Double temperature) {
        if (temperature == null) {
            return null;
        }
        if (temperature < 0 || temperature > 2) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "温度参数必须在0到2之间");
        }
        return temperature;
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
}
