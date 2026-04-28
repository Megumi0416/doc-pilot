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

    public HermesStreamCapture(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void acceptJsonPayload(String eventName, String data) {
        if (data == null || data.isBlank() || "[DONE]".equals(data.trim())) {
            return;
        }

        try {
            JsonNode payload = objectMapper.readTree(data);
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

        HermesToolCallSnapshot toolCall = new HermesToolCallSnapshot();
        toolCall.setAnchorOffset(content.length());
        toolCall.setArgumentsText("");
        toolCall.setCreatedAt(now);
        toolCall.setId(firstText(payload, "id"));
        if (toolCall.getId() == null || toolCall.getId().isBlank()) {
            toolCall.setId("progress-" + now + "-" + toolCalls.size());
        }
        toolCall.setName(name);
        toolCall.setPreview(buildPreview(payload));
        toolCall.setSource(SOURCE_PROGRESS);
        toolCall.setStatus("error".equals(firstText(payload, "phase")) ? STATUS_ERROR : STATUS_RUNNING);
        toolCall.setUpdatedAt(now);
        toolCalls.add(toolCall);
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
