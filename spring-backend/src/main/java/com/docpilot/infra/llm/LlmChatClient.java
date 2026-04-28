package com.docpilot.infra.llm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class LlmChatClient {

    private static final Duration STREAM_TIMEOUT = Duration.ofMinutes(30);

    private final ObjectMapper objectMapper;
    private final LlmRequestSupport llmRequestSupport = new LlmRequestSupport();
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public void streamChat(LlmChatStreamRequest streamRequest, OutputStream outputStream) {
        LlmProtocolType protocolType = requireProtocolType(streamRequest.protocolType());
        HttpRequest request = requestBuilder(streamRequest.baseUrl(), protocolType.getChatPath(), streamRequest.apiKey())
            .timeout(STREAM_TIMEOUT)
            .header("Accept", "application/json, text/event-stream")
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(buildRequestBody(streamRequest), StandardCharsets.UTF_8))
            .build();

        HttpResponse<InputStream> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (IOException e) {
            throw new LlmClientException("无法连接模型服务", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmClientException("模型请求被中断", e);
        }

        if (!isSuccess(response.statusCode())) {
            throw new LlmClientException(extractErrorMessage(readBody(response.body()), response.statusCode()));
        }

        String contentType = response.headers().firstValue("content-type").orElse("");
        if (contentType.contains("application/json")) {
            handleJsonResponse(response.body(), outputStream);
            return;
        }

        streamEventResponse(response.body(), outputStream);
    }

    private HttpRequest.Builder requestBuilder(String baseUrl, String path, String apiKey) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(llmRequestSupport.resolveUri(baseUrl, path));
        String authorization = llmRequestSupport.normalizeAuthorization(apiKey);
        if (authorization != null) {
            builder.header("Authorization", authorization);
        }
        return builder;
    }

    private String buildRequestBody(LlmChatStreamRequest request) {
        return request.protocolType() == LlmProtocolType.RESPONSES
            ? buildResponsesRequestBody(request)
            : buildChatCompletionsRequestBody(request);
    }

    private String buildChatCompletionsRequestBody(LlmChatStreamRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", request.model());
        body.put("stream", true);
        if (request.temperature() != null) {
            body.put("temperature", request.temperature());
        }
        body.put("messages", buildChatMessages(request.systemPrompt(), request.messages()));
        try {
            return objectMapper.writeValueAsString(body);
        } catch (IOException e) {
            throw new LlmClientException("模型请求参数序列化失败", e);
        }
    }

    private String buildResponsesRequestBody(LlmChatStreamRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", request.model());
        body.put("stream", true);
        if (request.temperature() != null) {
            body.put("temperature", request.temperature());
        }
        if (request.systemPrompt() != null && !request.systemPrompt().isBlank()) {
            body.put("instructions", request.systemPrompt().trim());
        }
        body.put("input", request.messages().stream()
            .map(message -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("role", message.role());
                item.put("content", List.of(Map.of(
                    "type", "input_text",
                    "text", message.content()
                )));
                return item;
            })
            .toList());
        try {
            return objectMapper.writeValueAsString(body);
        } catch (IOException e) {
            throw new LlmClientException("模型请求参数序列化失败", e);
        }
    }

    private List<Map<String, String>> buildChatMessages(String systemPrompt, List<LlmChatMessage> messages) {
        List<Map<String, String>> items = new java.util.ArrayList<>();
        if (systemPrompt != null && !systemPrompt.isBlank()) {
            Map<String, String> systemMessage = new LinkedHashMap<>();
            systemMessage.put("role", "system");
            systemMessage.put("content", systemPrompt.trim());
            items.add(systemMessage);
        }

        for (LlmChatMessage message : messages) {
            Map<String, String> item = new LinkedHashMap<>();
            item.put("role", message.role());
            item.put("content", message.content());
            items.add(item);
        }
        return items;
    }

    private void handleJsonResponse(InputStream inputStream, OutputStream outputStream) {
        String body = readBody(inputStream);
        if (body.isBlank()) {
            return;
        }
        writeRawEvent(outputStream, "data: " + body + "\n\n");
    }

    private void streamEventResponse(InputStream inputStream, OutputStream outputStream) {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            StringBuilder block = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isEmpty()) {
                    processEventBlock(block.toString(), outputStream);
                    block.setLength(0);
                } else {
                    if (block.length() > 0) {
                        block.append('\n');
                    }
                    block.append(line);
                }
            }
            if (block.length() > 0) {
                processEventBlock(block.toString(), outputStream);
            }
        } catch (IOException e) {
            throw new LlmClientException("读取模型流式响应失败", e);
        }
    }

    private void processEventBlock(String block, OutputStream outputStream) {
        if (block == null || block.isBlank()) {
            return;
        }
        writeRawEvent(outputStream, block + "\n\n");
    }

    private void writeRawEvent(OutputStream outputStream, String event) {
        try {
            outputStream.write(event.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        } catch (IOException e) {
            throw new LlmClientException("写出模型流式响应失败", e);
        }
    }

    private String readBody(InputStream inputStream) {
        try (inputStream) {
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new LlmClientException("读取模型响应失败", e);
        }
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

    private boolean isSuccess(int statusCode) {
        return statusCode >= 200 && statusCode < 300;
    }

    private LlmProtocolType requireProtocolType(LlmProtocolType protocolType) {
        if (protocolType == null) {
            throw new LlmClientException("协议类型不能为空");
        }
        return protocolType;
    }
}
