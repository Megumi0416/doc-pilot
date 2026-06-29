package com.docpilot.infra.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class HermesAgentClient {

    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);
    private static final Duration STREAM_TIMEOUT = Duration.ofMinutes(30);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public String checkHealth(String baseUrl, String apiKey) {
        HttpRequest request = requestBuilder(baseUrl, "/health", apiKey)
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
            JsonNode jsonNode = objectMapper.readTree(body);
            String status = textOrNull(jsonNode.get("status"));
            return status == null || status.isBlank() ? body : status;
        } catch (IOException ignored) {
            return body;
        }
    }

    public List<HermesModelOption> listModels(String baseUrl, String apiKey) {
        HttpRequest request = requestBuilder(baseUrl, "/v1/models", apiKey)
            .timeout(REQUEST_TIMEOUT)
            .header("Accept", "application/json")
            .GET()
            .build();

        HttpResponse<String> response = sendString(request);
        if (!isSuccess(response.statusCode())) {
            throw new HermesAgentException(extractErrorMessage(response.body(), response.statusCode()));
        }

        try {
            return normalizeModels(objectMapper.readTree(response.body()));
        } catch (IOException e) {
            throw new HermesAgentException("Hermes 模型列表响应格式异常", e);
        }
    }

    public void streamChat(
        HermesChatStreamRequest streamRequest,
        OutputStream outputStream,
        HermesStreamCapture capture
    ) {
        HttpRequest request = requestBuilder(streamRequest.baseUrl(), "/v1/chat/completions", streamRequest.apiKey())
            .timeout(STREAM_TIMEOUT)
            .header("Accept", "application/json, text/event-stream")
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(buildChatRequestBody(streamRequest), StandardCharsets.UTF_8))
            .build();

        HttpResponse<InputStream> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (IOException e) {
            throw new HermesAgentException("无法连接 Hermes 服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new HermesAgentException("Hermes 请求被中断", e);
        }

        if (!isSuccess(response.statusCode())) {
            throw new HermesAgentException(extractErrorMessage(readBody(response.body()), response.statusCode()));
        }

        String contentType = response.headers().firstValue("content-type").orElse("");
        if (contentType.contains("application/json")) {
            handleJsonResponse(response.body(), outputStream, capture);
            return;
        }

        streamEventResponse(response.body(), outputStream, capture, true);
    }

    public void streamResponse(
        HermesResponseStreamRequest streamRequest,
        OutputStream outputStream,
        HermesStreamCapture capture
    ) {
        HttpRequest request = requestBuilder(streamRequest.baseUrl(), "/v1/responses", streamRequest.apiKey())
            .timeout(STREAM_TIMEOUT)
            .header("Accept", "application/json, text/event-stream")
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(buildResponsesRequestBody(streamRequest), StandardCharsets.UTF_8))
            .build();

        HttpResponse<InputStream> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (IOException e) {
            throw new HermesAgentException("无法连接 Hermes 服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new HermesAgentException("Hermes 请求被中断", e);
        }

        if (!isSuccess(response.statusCode())) {
            throw new HermesAgentException(extractErrorMessage(readBody(response.body()), response.statusCode()));
        }

        String contentType = response.headers().firstValue("content-type").orElse("");
        if (contentType.contains("application/json")) {
            handleJsonResponse(response.body(), outputStream, capture, "response.completed");
            return;
        }

        streamEventResponse(response.body(), outputStream, capture, false);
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
            return new URI(
                baseUri.getScheme(),
                baseUri.getAuthority(),
                nextPath,
                null,
                null
            );
        } catch (URISyntaxException e) {
            throw new HermesAgentException("Hermes API 地址格式不正确", e);
        }
    }

    public String normalizeBaseUrl(String rawBaseUrl) {
        if (rawBaseUrl == null || rawBaseUrl.isBlank()) {
            throw new HermesAgentException("请先填写 Hermes API 地址");
        }

        try {
            URI uri = new URI(rawBaseUrl.trim());
            String scheme = uri.getScheme();
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                throw new HermesAgentException("Hermes API 地址仅支持 http 或 https");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new HermesAgentException("Hermes API 地址缺少主机名");
            }

            String path = uri.getPath() == null ? "" : uri.getPath().replaceAll("/+$", "");
            if (path.equalsIgnoreCase("/v1")) {
                path = "";
            } else if (path.toLowerCase().endsWith("/v1")) {
                path = path.substring(0, path.length() - 3);
            }

            return new URI(uri.getScheme(), uri.getAuthority(), path, null, null).toString();
        } catch (URISyntaxException e) {
            throw new HermesAgentException("Hermes API 地址格式不正确", e);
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
            throw new HermesAgentException("无法连接 Hermes 服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new HermesAgentException("Hermes 请求被中断", e);
        }
    }

    private String buildChatRequestBody(HermesChatStreamRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", request.model());
        body.put("stream", true);
        body.put("messages", request.messages().stream()
            .map(message -> {
                Map<String, String> item = new LinkedHashMap<>();
                item.put("role", message.role());
                item.put("content", message.content());
                return item;
            })
            .toList());
        try {
            return objectMapper.writeValueAsString(body);
        } catch (IOException e) {
            throw new HermesAgentException("Hermes 请求参数序列化失败", e);
        }
    }

    private String buildResponsesRequestBody(HermesResponseStreamRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", request.model());
        body.put("input", request.input());
        body.put("stream", true);
        body.put("store", true);
        if (request.instructions() != null && !request.instructions().isBlank()) {
            body.put("instructions", request.instructions());
        }
        if (request.previousResponseId() != null && !request.previousResponseId().isBlank()) {
            body.put("previous_response_id", request.previousResponseId());
        } else {
            List<Map<String, String>> conversationHistory = buildResponsesConversationHistory(request);
            if (!conversationHistory.isEmpty()) {
                body.put("conversation_history", conversationHistory);
            }
        }
        try {
            return objectMapper.writeValueAsString(body);
        } catch (IOException e) {
            throw new HermesAgentException("Hermes 请求参数序列化失败", e);
        }
    }

    private List<Map<String, String>> buildResponsesConversationHistory(HermesResponseStreamRequest request) {
        List<Map<String, String>> history = new ArrayList<>();
        if (request.instructions() != null && !request.instructions().isBlank()) {
            history.add(chatMessageToMap(new HermesChatMessage("system", request.instructions())));
        }
        if (request.conversationHistory() != null && !request.conversationHistory().isEmpty()) {
            history.addAll(request.conversationHistory().stream()
                .map(this::chatMessageToMap)
                .toList());
        }
        return history;
    }

    private Map<String, String> chatMessageToMap(HermesChatMessage message) {
        Map<String, String> item = new LinkedHashMap<>();
        item.put("role", message.role());
        item.put("content", message.content());
        return item;
    }

    private void handleJsonResponse(InputStream inputStream, OutputStream outputStream, HermesStreamCapture capture) {
        handleJsonResponse(inputStream, outputStream, capture, "message");
    }

    private void handleJsonResponse(
        InputStream inputStream,
        OutputStream outputStream,
        HermesStreamCapture capture,
        String eventName
    ) {
        String body = readBody(inputStream);
        if (body.isBlank()) {
            return;
        }
        capture.acceptJsonPayload(eventName, body);
        String rawEvent = "message".equals(eventName)
            ? "data: " + body + "\n\n"
            : "event: " + eventName + "\n" + "data: " + body + "\n\n";
        writeRawEvent(outputStream, rawEvent);
    }

    private void streamEventResponse(
        InputStream inputStream,
        OutputStream outputStream,
        HermesStreamCapture capture,
        boolean forwardDone
    ) {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            StringBuilder block = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) {
                    if (processEventBlock(block.toString(), outputStream, capture, forwardDone)) {
                        return;
                    }
                    block.setLength(0);
                } else {
                    if (block.length() > 0) {
                        block.append('\n');
                    }
                    block.append(line);
                }
            }
            if (block.length() > 0) {
                processEventBlock(block.toString(), outputStream, capture, forwardDone);
            }
        } catch (IOException e) {
            throw new HermesAgentException("读取 Hermes 流式响应失败", e);
        }
    }

    private boolean processEventBlock(
        String block,
        OutputStream outputStream,
        HermesStreamCapture capture,
        boolean forwardDone
    ) {
        if (block == null || block.isBlank()) {
            return false;
        }

        ParsedEvent parsedEvent = parseEventBlock(block);
        if (parsedEvent != null) {
            if ("[DONE]".equals(parsedEvent.data())) {
                if (forwardDone) {
                    writeRawEvent(outputStream, block + "\n\n");
                }
                return true;
            }
            capture.acceptJsonPayload(parsedEvent.eventName(), parsedEvent.data());
        }

        writeRawEvent(outputStream, block + "\n\n");
        return false;
    }

    private ParsedEvent parseEventBlock(String block) {
        String eventName = "message";
        List<String> dataLines = new ArrayList<>();

        for (String rawLine : block.split("\n")) {
            String line = rawLine.stripTrailing();
            if (line.isBlank()) {
                continue;
            }
            if (line.startsWith("event:")) {
                String nextEventName = line.substring(6).trim();
                eventName = nextEventName.isBlank() ? "message" : nextEventName;
                continue;
            }
            if (line.startsWith("data:")) {
                dataLines.add(line.substring(5).stripLeading());
            }
        }

        if (dataLines.isEmpty()) {
            return null;
        }
        return new ParsedEvent(eventName, String.join("\n", dataLines));
    }

    private void writeRawEvent(OutputStream outputStream, String event) {
        try {
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException e) {
            throw new HermesAgentException("写出 Agent 流式响应失败", e);
        }
    }

    private String readBody(InputStream inputStream) {
        try (inputStream) {
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new HermesAgentException("读取 Hermes 响应失败", e);
        }
    }

    private String extractErrorMessage(String body, int statusCode) {
        if (body == null || body.isBlank()) {
            return "Hermes 请求失败（HTTP " + statusCode + "）";
        }
        try {
            JsonNode jsonNode = objectMapper.readTree(body);
            String message = firstText(jsonNode, "error", "message", "detail");
            return message == null || message.isBlank() ? body : message;
        } catch (IOException ignored) {
            return body;
        }
    }

    private List<HermesModelOption> normalizeModels(JsonNode payload) {
        JsonNode rawModels = payload.has("data") && payload.get("data").isArray()
            ? payload.get("data")
            : payload.has("models") && payload.get("models").isArray()
                ? payload.get("models")
                : objectMapper.createArrayNode();
        Set<String> seen = new LinkedHashSet<>();
        List<HermesModelOption> result = new ArrayList<>();

        for (JsonNode rawModel : rawModels) {
            String id = textOrNull(rawModel.get("id"));
            if (id == null || id.isBlank() || seen.contains(id)) {
                continue;
            }
            seen.add(id);
            String label = firstText(rawModel, "name");
            result.add(new HermesModelOption(id, label == null || label.isBlank() ? id : label));
        }
        return result;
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

    private record ParsedEvent(String eventName, String data) {
    }
}
