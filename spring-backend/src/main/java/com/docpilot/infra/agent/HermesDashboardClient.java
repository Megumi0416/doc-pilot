package com.docpilot.infra.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Component
@RequiredArgsConstructor
public class HermesDashboardClient {

    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public String checkStatus(String dashboardBaseUrl, String apiKey) {
        HttpRequest request = requestBuilder(dashboardBaseUrl, "/api/status", apiKey)
            .timeout(REQUEST_TIMEOUT)
            .header("Accept", "application/json, text/plain")
            .GET()
            .build();

        HttpResponse<String> response = sendString(request);
        if (!isSuccess(response.statusCode())) {
            throw new HermesAgentException(extractErrorMessage(response.body(), response.statusCode()));
        }

        String body = response.body();
        if (body == null || body.isBlank()) {
            return "ok";
        }
        try {
            JsonNode root = objectMapper.readTree(body);
            String status = firstText(root, "status", "state");
            String version = firstText(root, "version", "hermes_version");
            if (status != null && version != null) {
                return status + " / " + version;
            }
            if (status != null) {
                return status;
            }
            return body;
        } catch (IOException ignored) {
            return body;
        }
    }

    public HermesContextUsageReport fetchContextUsageByResponse(
        String dashboardBaseUrl,
        String apiKey,
        String responseId
    ) {
        if (responseId == null || responseId.isBlank()) {
            throw new HermesAgentException("response_id不能为空");
        }
        String encodedResponseId = URLEncoder.encode(responseId, StandardCharsets.UTF_8).replace("+", "%20");
        HttpRequest request = requestBuilder(
            dashboardBaseUrl,
            "/api/plugins/context-usage/by-response/" + encodedResponseId,
            apiKey
        )
            .timeout(REQUEST_TIMEOUT)
            .header("Accept", "application/json")
            .GET()
            .build();

        HttpResponse<String> response = sendString(request);
        if (!isSuccess(response.statusCode())) {
            throw new HermesAgentException(extractErrorMessage(response.body(), response.statusCode()));
        }

        try {
            String body = response.body() == null ? "{}" : response.body();
            JsonNode root = objectMapper.readTree(body);
            JsonNode responseNode = objectOrNull(root.get("response"));
            JsonNode snapshotNode = objectOrNull(root.get("snapshot"));
            JsonNode contextNode = objectOrNull(root.get("context"));
            JsonNode sessionNode = objectOrNull(root.get("session"));
            JsonNode liveSessionNode = objectOrNull(sessionNode == null ? null : sessionNode.get("live"));
            JsonNode logicalSessionNode = objectOrNull(sessionNode == null ? null : sessionNode.get("logical"));

            HermesTokenUsage snapshotUsage = normalizeUsage(objectOrNull(snapshotNode == null ? null : snapshotNode.get("usage")));
            HermesTokenUsage responseUsage = normalizeUsage(objectOrNull(responseNode == null ? null : responseNode.get("usage")));
            HermesTokenUsage usage = snapshotUsage != null && snapshotUsage.hasAnyToken() ? snapshotUsage : responseUsage;

            return new HermesContextUsageReport(
                body,
                firstText(responseNode, "status"),
                usage,
                normalizeSessionUsage(liveSessionNode),
                normalizeSessionUsage(logicalSessionNode),
                firstText(liveSessionNode, "id"),
                firstText(logicalSessionNode, "root_session_id"),
                firstText(logicalSessionNode, "tip_session_id"),
                intOrNull(contextNode == null ? null : contextNode.get("compression_count")),
                longOrNull(contextNode == null ? null : contextNode.get("context_length")),
                decimalOrNull(contextNode == null ? null : contextNode.get("usage_percent"))
            );
        } catch (IOException e) {
            throw new HermesAgentException("Dashboard上下文用量响应格式异常", e);
        }
    }

    public String normalizeBaseUrl(String rawBaseUrl) {
        if (rawBaseUrl == null || rawBaseUrl.isBlank()) {
            throw new HermesAgentException("请先填写 Dashboard API 地址");
        }
        try {
            URI uri = new URI(rawBaseUrl.trim());
            String scheme = uri.getScheme();
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                throw new HermesAgentException("Dashboard API 地址仅支持 http 或 https");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new HermesAgentException("Dashboard API 地址缺少主机名");
            }
            String path = uri.getPath() == null ? "" : uri.getPath().replaceAll("/+$", "");
            return new URI(uri.getScheme(), uri.getAuthority(), path, null, null).toString();
        } catch (URISyntaxException e) {
            throw new HermesAgentException("Dashboard API 地址格式不正确", e);
        }
    }

    private HttpRequest.Builder requestBuilder(String baseUrl, String path, String apiKey) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(resolveUri(baseUrl, path));
        String authorization = normalizeAuthorization(apiKey);
        if (authorization != null) {
            builder.header("Authorization", authorization);
        }
        return builder;
    }

    private URI resolveUri(String rawBaseUrl, String path) {
        String normalizedBaseUrl = normalizeBaseUrl(rawBaseUrl);
        try {
            URI baseUri = new URI(normalizedBaseUrl);
            String basePath = baseUri.getPath() == null ? "" : baseUri.getPath().replaceAll("/+$", "");
            String nextPath = basePath + (path.startsWith("/") ? path : "/" + path);
            return new URI(baseUri.getScheme(), baseUri.getAuthority(), nextPath, null, null);
        } catch (URISyntaxException e) {
            throw new HermesAgentException("Dashboard API 地址格式不正确", e);
        }
    }

    private String normalizeAuthorization(String rawApiKey) {
        if (rawApiKey == null || rawApiKey.isBlank()) {
            return null;
        }
        String trimmed = rawApiKey.trim();
        if (trimmed.regionMatches(true, 0, "bearer ", 0, 7)) {
            String token = trimmed.substring(7).trim();
            return token.isEmpty() ? null : "Bearer " + token;
        }
        return "Bearer " + trimmed;
    }

    private HttpResponse<String> sendString(HttpRequest request) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new HermesAgentException("无法连接 Dashboard 服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new HermesAgentException("Dashboard 请求被中断", e);
        }
    }

    private String extractErrorMessage(String body, int statusCode) {
        if (body == null || body.isBlank()) {
            return "Dashboard 请求失败（HTTP " + statusCode + "）";
        }
        try {
            JsonNode root = objectMapper.readTree(body);
            String message = firstText(root, "error", "message", "detail");
            return message == null || message.isBlank() ? body : message;
        } catch (IOException ignored) {
            return body;
        }
    }

    private HermesTokenUsage normalizeSessionUsage(JsonNode node) {
        if (node == null) {
            return null;
        }
        return new HermesTokenUsage(
            longOrNull(node.get("input_tokens")),
            longOrNull(node.get("output_tokens")),
            longOrNull(node.get("total_tokens")),
            longOrNull(node.get("cache_read_tokens")),
            longOrNull(node.get("cache_write_tokens")),
            longOrNull(node.get("reasoning_tokens"))
        );
    }

    private HermesTokenUsage normalizeUsage(JsonNode usageNode) {
        if (usageNode == null) {
            return null;
        }
        JsonNode inputDetails = objectOrNull(usageNode.get("input_tokens_details"));
        JsonNode outputDetails = objectOrNull(usageNode.get("output_tokens_details"));
        Long inputTokens = firstLong(usageNode, "input_tokens", "prompt_tokens");
        Long outputTokens = firstLong(usageNode, "output_tokens", "completion_tokens");
        Long totalTokens = longOrNull(usageNode.get("total_tokens"));
        Long cacheReadTokens = firstLong(usageNode, "cache_read_tokens", "cached_tokens");
        if (cacheReadTokens == null && inputDetails != null) {
            cacheReadTokens = firstLong(inputDetails, "cached_tokens", "cache_read_tokens");
        }
        Long cacheWriteTokens = firstLong(usageNode, "cache_write_tokens", "cache_creation_tokens");
        if (cacheWriteTokens == null && inputDetails != null) {
            cacheWriteTokens = firstLong(inputDetails, "cache_write_tokens", "cache_creation_tokens");
        }
        Long reasoningTokens = firstLong(usageNode, "reasoning_tokens");
        if (reasoningTokens == null && outputDetails != null) {
            reasoningTokens = firstLong(outputDetails, "reasoning_tokens");
        }

        HermesTokenUsage usage = new HermesTokenUsage(
            inputTokens,
            outputTokens,
            totalTokens,
            cacheReadTokens,
            cacheWriteTokens,
            reasoningTokens
        );
        return usage.hasAnyToken() ? usage : null;
    }

    private Long firstLong(JsonNode node, String... fieldNames) {
        if (node == null || fieldNames == null) {
            return null;
        }
        for (String fieldName : fieldNames) {
            Long value = longOrNull(node.get(fieldName));
            if (value != null) {
                return value;
            }
        }
        return null;
    }

    private String firstText(JsonNode node, String... fieldNames) {
        if (node == null || fieldNames == null) {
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

    private JsonNode objectOrNull(JsonNode node) {
        return node == null || !node.isObject() ? null : node;
    }

    private String textOrNull(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        if (node.isTextual() || node.isNumber() || node.isBoolean()) {
            return node.asText();
        }
        return null;
    }

    private Long longOrNull(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        if (node.canConvertToLong()) {
            return node.asLong();
        }
        if (node.isTextual()) {
            try {
                return Long.parseLong(node.asText());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private Integer intOrNull(JsonNode node) {
        Long value = longOrNull(node);
        return value == null ? null : value.intValue();
    }

    private BigDecimal decimalOrNull(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        if (node.isNumber()) {
            return node.decimalValue();
        }
        if (node.isTextual()) {
            try {
                return new BigDecimal(node.asText());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private boolean isSuccess(int statusCode) {
        return statusCode >= 200 && statusCode < 300;
    }
}
