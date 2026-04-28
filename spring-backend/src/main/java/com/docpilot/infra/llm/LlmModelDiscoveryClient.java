package com.docpilot.infra.llm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class LlmModelDiscoveryClient {

    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);

    private final ObjectMapper objectMapper;
    private final LlmRequestSupport llmRequestSupport = new LlmRequestSupport();
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public List<LlmModelOption> discoverModels(String baseUrl, String apiKey, LlmProtocolType protocolType) {
        LlmProtocolType resolvedProtocolType = requireProtocolType(protocolType);
        HttpRequest request = requestBuilder(baseUrl, resolvedProtocolType.getModelDiscoveryPath(), apiKey)
            .timeout(REQUEST_TIMEOUT)
            .header("Accept", "application/json")
            .GET()
            .build();

        HttpResponse<String> response = sendString(request);
        if (!isSuccess(response.statusCode())) {
            throw new LlmClientException(extractErrorMessage(response.body(), response.statusCode()));
        }

        try {
            return normalizeModels(objectMapper.readTree(response.body()));
        } catch (IOException e) {
            throw new LlmClientException("模型列表响应格式异常", e);
        }
    }

    private HttpRequest.Builder requestBuilder(String baseUrl, String path, String apiKey) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(llmRequestSupport.resolveUri(baseUrl, path));
        String authorization = llmRequestSupport.normalizeAuthorization(apiKey);
        if (authorization != null) {
            builder.header("Authorization", authorization);
        }
        return builder;
    }

    private HttpResponse<String> sendString(HttpRequest request) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new LlmClientException("无法连接模型服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmClientException("模型请求被中断", e);
        }
    }

    private List<LlmModelOption> normalizeModels(JsonNode payload) {
        JsonNode rawModels = payload.has("data") && payload.get("data").isArray()
            ? payload.get("data")
            : payload.has("models") && payload.get("models").isArray()
                ? payload.get("models")
                : objectMapper.createArrayNode();
        Set<String> seen = new LinkedHashSet<>();
        List<LlmModelOption> result = new ArrayList<>();

        for (JsonNode rawModel : rawModels) {
            String id = textOrNull(rawModel.get("id"));
            if (id == null || id.isBlank() || seen.contains(id)) {
                continue;
            }
            seen.add(id);
            String label = firstText(rawModel, "name");
            result.add(new LlmModelOption(id, label == null || label.isBlank() ? id : label));
        }
        return result;
    }

    private String extractErrorMessage(String body, int statusCode) {
        if (body == null || body.isBlank()) {
            return "模型请求失败（HTTP " + statusCode + "）";
        }
        try {
            JsonNode jsonNode = objectMapper.readTree(body);
            String message = firstText(jsonNode, "error", "message", "detail");
            return message == null || message.isBlank() ? body : message;
        } catch (IOException ignored) {
            return body;
        }
    }

    private LlmProtocolType requireProtocolType(LlmProtocolType protocolType) {
        if (protocolType == null) {
            throw new LlmClientException("协议类型不能为空");
        }
        return protocolType;
    }

    private boolean isSuccess(int statusCode) {
        return statusCode >= 200 && statusCode < 300;
    }

    private String firstText(JsonNode node, String... fieldNames) {
        if (node == null) {
            return null;
        }
        for (String fieldName : fieldNames) {
            String value = textOrNull(node.get(fieldName));
            if (value != null) {
                return value;
            }
        }
        return null;
    }

    private String textOrNull(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        if (node.isTextual()) {
            return node.asText();
        }
        if (node.isNumber() || node.isBoolean()) {
            return node.asText();
        }
        return null;
    }
}
