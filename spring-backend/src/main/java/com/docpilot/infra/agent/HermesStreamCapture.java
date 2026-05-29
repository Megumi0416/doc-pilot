package com.docpilot.infra.agent;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;

public class HermesStreamCapture {

    private static final String SOURCE_TOOL_CALL = "tool_call";
    private static final String SOURCE_PROGRESS = "progress";
    private static final String STATUS_RUNNING = "running";
    private static final String STATUS_COMPLETE = "complete";
    private static final String STATUS_ERROR = "error";

    private final ObjectMapper objectMapper;
    private final StringBuilder content = new StringBuilder();
    private final StringBuilder reasoning = new StringBuilder();
    private final List<HermesToolCallSnapshot> toolCalls = new ArrayList<>();
    private String responseId;
    private String responseStatus;
    private String rawResponseUsageJson;
    private HermesTokenUsage responseUsage;
    private int nextResponsesToolIndex = 0;
    private boolean receivedResponsesTextDelta = false;

    public HermesStreamCapture(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void acceptJsonPayload(String eventName, String data) {
        if (data == null || data.isBlank() || "[DONE]".equals(data.trim())) {
            return;
        }

        try {
            JsonNode payload = objectMapper.readTree(data);
            if (eventName != null && eventName.startsWith("response.")) {
                appendResponsesPayload(eventName, payload);
                return;
            }
            if ("hermes.tool.progress".equals(eventName)) {
                appendToolProgress(payload);
                return;
            }
            appendChatDelta(payload);
        } catch (JsonProcessingException ignored) {
            // Hermes may emit non-JSON keepalive chunks. They are still proxied to the client.
        }
    }

    public String getContent() {
        return content.toString();
    }

    public String getReasoning() {
        return reasoning.toString();
    }

    public List<HermesToolCallSnapshot> getToolCalls() {
        return toolCalls;
    }

    public String getResponseId() {
        return responseId;
    }

    public String getResponseStatus() {
        return responseStatus;
    }

    public String getRawResponseUsageJson() {
        return rawResponseUsageJson;
    }

    public HermesTokenUsage getResponseUsage() {
        return responseUsage;
    }

    public void completeRunningToolCalls() {
        long now = System.currentTimeMillis();
        for (HermesToolCallSnapshot toolCall : toolCalls) {
            if ("running".equals(toolCall.getStatus()) || "pending".equals(toolCall.getStatus())) {
                toolCall.setStatus(STATUS_COMPLETE);
                toolCall.setUpdatedAt(now);
            }
        }
    }

    public void failRunningToolCalls() {
        long now = System.currentTimeMillis();
        for (HermesToolCallSnapshot toolCall : toolCalls) {
            if ("running".equals(toolCall.getStatus()) || "pending".equals(toolCall.getStatus())) {
                toolCall.setStatus(STATUS_ERROR);
                toolCall.setUpdatedAt(now);
            }
        }
    }

    private void appendChatDelta(JsonNode payload) {
        JsonNode firstChoice = firstArrayItem(payload.get("choices"));
        JsonNode delta = objectOrNull(firstChoice == null ? null : firstChoice.get("delta"));
        JsonNode message = objectOrNull(firstChoice == null ? null : firstChoice.get("message"));

        String contentDelta = firstText(delta, "content");
        if (contentDelta == null) {
            contentDelta = firstText(message, "content");
        }
        if (contentDelta != null && !contentDelta.isEmpty()) {
            content.append(contentDelta);
        }

        String reasoningDelta = firstText(delta, "reasoning", "reasoning_content");
        if (reasoningDelta == null) {
            reasoningDelta = firstText(message, "reasoning", "reasoning_content");
        }
        if (reasoningDelta != null && !reasoningDelta.isEmpty()) {
            reasoning.append(reasoningDelta);
        }

        mergeToolCallDeltas(delta == null ? null : delta.get("tool_calls"), false);
        mergeToolCallDeltas(message == null ? null : message.get("tool_calls"), true);
    }

    private void appendResponsesPayload(String eventName, JsonNode payload) {
        if ("response.created".equals(eventName)) {
            JsonNode responseNode = objectOrNull(payload.get("response"));
            updateResponseMetadata(responseNode);
            return;
        }

        if ("response.output_text.delta".equals(eventName)) {
            String delta = textOrNull(payload.get("delta"));
            if (delta != null && !delta.isEmpty()) {
                receivedResponsesTextDelta = true;
                content.append(delta);
            }
            return;
        }

        if ("response.output_item.added".equals(eventName) || "response.output_item.done".equals(eventName)) {
            JsonNode itemNode = objectOrNull(payload.get("item"));
            if (itemNode != null) {
                appendResponsesOutputItem(itemNode, eventName);
            }
            return;
        }

        if ("response.completed".equals(eventName)
            || "response.failed".equals(eventName)
            || "response.incomplete".equals(eventName)) {
            JsonNode responseNode = objectOrNull(payload.get("response"));
            if (responseNode == null && "response".equals(textOrNull(payload.get("object")))) {
                responseNode = payload;
            }
            updateResponseMetadata(responseNode);
            if (responseStatus == null || responseStatus.isBlank()) {
                responseStatus = eventName.substring("response.".length());
            }
            if (responseNode != null && !receivedResponsesTextDelta) {
                String finalText = extractResponsesText(responseNode);
                if (finalText != null && !finalText.isEmpty()) {
                    content.append(finalText);
                }
            }

            // Fallback: also check top-level usage if not found in response node
            if (responseUsage == null) {
                JsonNode topLevelUsage = objectOrNull(payload.get("usage"));
                if (topLevelUsage != null) {
                    responseUsage = normalizeUsage(topLevelUsage);
                    if (rawResponseUsageJson == null) {
                        try {
                            rawResponseUsageJson = objectMapper.writeValueAsString(topLevelUsage);
                        } catch (JsonProcessingException ignored) {
                        }
                    }
                }
            }
        }
    }

    private void updateResponseMetadata(JsonNode responseNode) {
        if (responseNode == null) {
            return;
        }
        String nextResponseId = textOrNull(responseNode.get("id"));
        if (nextResponseId != null && !nextResponseId.isBlank()) {
            responseId = nextResponseId;
        }
        String nextStatus = textOrNull(responseNode.get("status"));
        if (nextStatus != null && !nextStatus.isBlank()) {
            responseStatus = nextStatus;
        }

        JsonNode usageNode = objectOrNull(responseNode.get("usage"));
        if (usageNode != null) {
            responseUsage = normalizeUsage(usageNode);
            try {
                rawResponseUsageJson = objectMapper.writeValueAsString(usageNode);
            } catch (JsonProcessingException ignored) {
                rawResponseUsageJson = usageNode.toString();
            }
        }
    }

    private void appendResponsesOutputItem(JsonNode itemNode, String eventName) {
        String itemType = textOrNull(itemNode.get("type"));
        if ("function_call".equals(itemType) && "response.output_item.done".equals(eventName)) {
            String callId = textOrNull(itemNode.get("call_id"));
            String functionName = textOrNull(itemNode.get("name"));
            String argumentsText = argumentsText(itemNode.get("arguments"), true);
            long now = System.currentTimeMillis();
            HermesToolCallSnapshot toolCall = findToolCallById(callId);
            int streamIndex = toolCall != null && toolCall.getStreamIndex() != null
                ? toolCall.getStreamIndex()
                : nextResponsesToolIndex++;
            if (toolCall == null) {
                toolCall = new HermesToolCallSnapshot();
                toolCall.setAnchorOffset(content.length());
                toolCall.setCreatedAt(now);
                toolCall.setId(callId == null || callId.isBlank() ? "tool-" + streamIndex + "-" + now : callId);
                toolCalls.add(toolCall);
            }
            toolCall.setArgumentsText(argumentsText == null ? "" : argumentsText);
            toolCall.setName(functionName == null || functionName.isBlank() ? "tool #" + (streamIndex + 1) : functionName);
            toolCall.setSource(SOURCE_TOOL_CALL);
            toolCall.setStatus(STATUS_COMPLETE);
            toolCall.setStreamIndex(streamIndex);
            toolCall.setUpdatedAt(now);
            return;
        }

        if ("function_call_output".equals(itemType) && "response.output_item.added".equals(eventName)) {
            long now = System.currentTimeMillis();
            String callId = textOrNull(itemNode.get("call_id"));
            HermesToolCallSnapshot toolCall = findToolCallById(callId);
            if (toolCall == null) {
                toolCall = new HermesToolCallSnapshot();
                toolCall.setAnchorOffset(content.length());
                toolCall.setArgumentsText("");
                toolCall.setCreatedAt(now);
                toolCall.setId(callId == null || callId.isBlank() ? "progress-" + now + "-" + toolCalls.size() : callId);
                toolCall.setName("tool");
                toolCall.setSource(SOURCE_PROGRESS);
                toolCalls.add(toolCall);
            }
            toolCall.setPreview(extractResponsesOutputPreview(itemNode));
            toolCall.setStatus(resolveStatusFromPhase(textOrNull(itemNode.get("status")), STATUS_COMPLETE));
            toolCall.setUpdatedAt(now);
        }
    }

    private String extractResponsesText(JsonNode responseNode) {
        JsonNode outputNode = responseNode.get("output");
        if (outputNode == null || !outputNode.isArray()) {
            return null;
        }
        StringBuilder text = new StringBuilder();
        for (JsonNode itemNode : outputNode) {
            if (!"message".equals(textOrNull(itemNode.get("type")))) {
                continue;
            }
            JsonNode contentNode = itemNode.get("content");
            if (contentNode == null || !contentNode.isArray()) {
                continue;
            }
            for (JsonNode contentItem : contentNode) {
                String contentType = textOrNull(contentItem.get("type"));
                if ("output_text".equals(contentType) || "input_text".equals(contentType)) {
                    String itemText = textOrNull(contentItem.get("text"));
                    if (itemText != null) {
                        text.append(itemText);
                    }
                }
            }
        }
        return text.toString();
    }

    private String extractResponsesOutputPreview(JsonNode itemNode) {
        JsonNode outputNode = itemNode.get("output");
        if (outputNode == null || !outputNode.isArray()) {
            return null;
        }
        List<String> texts = new ArrayList<>();
        for (JsonNode outputItem : outputNode) {
            String text = textOrNull(outputItem.get("text"));
            if (text != null && !text.isBlank()) {
                texts.add(text);
            }
        }
        return texts.isEmpty() ? null : String.join("\n", texts);
    }

    private HermesTokenUsage normalizeUsage(JsonNode usageNode) {
        if (usageNode == null) {
            return null;
        }
        JsonNode inputDetails = objectOrNull(usageNode.get("input_tokens_details"));
        JsonNode outputDetails = objectOrNull(usageNode.get("output_tokens_details"));
        HermesTokenUsage usage = new HermesTokenUsage(
            firstLong(usageNode, "input_tokens", "prompt_tokens"),
            firstLong(usageNode, "output_tokens", "completion_tokens"),
            longOrNull(usageNode.get("total_tokens")),
            firstLong(usageNode, "cache_read_tokens", "cached_tokens") == null && inputDetails != null
                ? firstLong(inputDetails, "cached_tokens", "cache_read_tokens")
                : firstLong(usageNode, "cache_read_tokens", "cached_tokens"),
            firstLong(usageNode, "cache_write_tokens", "cache_creation_tokens") == null && inputDetails != null
                ? firstLong(inputDetails, "cache_write_tokens", "cache_creation_tokens")
                : firstLong(usageNode, "cache_write_tokens", "cache_creation_tokens"),
            firstLong(usageNode, "reasoning_tokens") == null && outputDetails != null
                ? firstLong(outputDetails, "reasoning_tokens")
                : firstLong(usageNode, "reasoning_tokens")
        );
        return usage.hasAnyToken() ? usage : null;
    }

    private void mergeToolCallDeltas(JsonNode rawToolCalls, boolean complete) {
        if (rawToolCalls == null || !rawToolCalls.isArray()) {
            return;
        }

        int position = 0;
        for (JsonNode rawToolCall : rawToolCalls) {
            JsonNode functionNode = objectOrNull(rawToolCall.get("function"));
            int streamIndex = rawToolCall.has("index") && rawToolCall.get("index").canConvertToInt()
                ? rawToolCall.get("index").asInt()
                : position;
            String id = textOrNull(rawToolCall.get("id"));
            String name = firstText(functionNode, "name");
            if (name == null) {
                name = firstText(rawToolCall, "name");
            }
            String argumentsChunk = argumentsText(functionNode == null ? null : functionNode.get("arguments"), complete);

            HermesToolCallSnapshot current = findToolCall(id, streamIndex);
            long now = System.currentTimeMillis();
            if (current == null) {
                current = new HermesToolCallSnapshot();
                current.setAnchorOffset(content.length());
                current.setArgumentsText("");
                current.setCreatedAt(now);
                current.setId(id == null || id.isBlank() ? "tool-" + streamIndex + "-" + now : id);
                current.setName(name == null || name.isBlank() ? "tool #" + (streamIndex + 1) : name);
                current.setSource(SOURCE_TOOL_CALL);
                current.setStatus(complete ? STATUS_COMPLETE : STATUS_RUNNING);
                current.setStreamIndex(streamIndex);
                current.setUpdatedAt(now);
                toolCalls.add(current);
            }

            current.setId(id == null || id.isBlank() ? current.getId() : id);
            current.setName(name == null || name.isBlank() ? current.getName() : name);
            current.setArgumentsText((current.getArgumentsText() == null ? "" : current.getArgumentsText())
                + (argumentsChunk == null ? "" : argumentsChunk));
            current.setStatus(complete ? STATUS_COMPLETE : current.getStatus());
            current.setUpdatedAt(now);
            position++;
        }
    }

    private void appendToolProgress(JsonNode payload) {
        long now = System.currentTimeMillis();
        String name = firstText(payload, "tool", "name");
        if (name == null || name.isBlank()) {
            name = "tool";
        }

        String id = firstText(payload, "id");
        HermesToolCallSnapshot toolCall = findToolCallById(id);
        if (toolCall == null) {
            toolCall = new HermesToolCallSnapshot();
            toolCall.setAnchorOffset(content.length());
            toolCall.setArgumentsText("");
            toolCall.setCreatedAt(now);
            toolCall.setId(id == null || id.isBlank() ? "progress-" + now + "-" + toolCalls.size() : id);
            toolCall.setSource(SOURCE_PROGRESS);
            toolCalls.add(toolCall);
        }
        toolCall.setName(name);
        toolCall.setPreview(buildPreview(payload));
        toolCall.setStatus(resolveStatusFromPhase(firstText(payload, "phase"), STATUS_RUNNING));
        toolCall.setUpdatedAt(now);
    }

    private HermesToolCallSnapshot findToolCallById(String id) {
        if (id == null || id.isBlank()) {
            return null;
        }
        for (HermesToolCallSnapshot toolCall : toolCalls) {
            if (id.equals(toolCall.getId())) {
                return toolCall;
            }
        }
        return null;
    }

    private String resolveStatusFromPhase(String phase, String fallback) {
        if (phase == null || phase.isBlank()) {
            return fallback;
        }
        String normalized = phase.trim().toLowerCase();
        if ("error".equals(normalized) || "failed".equals(normalized)) {
            return STATUS_ERROR;
        }
        if ("complete".equals(normalized)
            || "completed".equals(normalized)
            || "done".equals(normalized)
            || "succeeded".equals(normalized)) {
            return STATUS_COMPLETE;
        }
        return STATUS_RUNNING;
    }

    private HermesToolCallSnapshot findToolCall(String id, int streamIndex) {
        for (HermesToolCallSnapshot toolCall : toolCalls) {
            if (id != null && !id.isBlank() && id.equals(toolCall.getId())) {
                return toolCall;
            }
            if (toolCall.getStreamIndex() != null && toolCall.getStreamIndex() == streamIndex) {
                return toolCall;
            }
        }
        return null;
    }

    private String buildPreview(JsonNode payload) {
        String emoji = firstText(payload, "emoji");
        String label = firstText(payload, "label", "preview", "message");
        if (emoji == null || emoji.isBlank()) {
            return label;
        }
        if (label == null || label.isBlank()) {
            return emoji;
        }
        return emoji + " " + label;
    }

    private String argumentsText(JsonNode rawArguments, boolean pretty) {
        if (rawArguments == null || rawArguments.isMissingNode() || rawArguments.isNull()) {
            return null;
        }
        if (rawArguments.isTextual()) {
            return rawArguments.asText();
        }
        try {
            return pretty
                ? objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(rawArguments)
                : objectMapper.writeValueAsString(rawArguments);
        } catch (JsonProcessingException ignored) {
            return rawArguments.toString();
        }
    }

    private JsonNode firstArrayItem(JsonNode node) {
        if (node == null || !node.isArray() || node.isEmpty()) {
            return null;
        }
        return node.get(0);
    }

    private JsonNode objectOrNull(JsonNode node) {
        return node == null || !node.isObject() ? null : node;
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

    private Long firstLong(JsonNode node, String... fieldNames) {
        if (node == null) {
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
