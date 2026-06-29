package com.docpilot.infra.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HermesAgentClientTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HermesAgentClient client = new HermesAgentClient(objectMapper);

    @Test
    void responsesRequestBodyStoresConversationState() throws Exception {
        HermesResponseStreamRequest request = new HermesResponseStreamRequest(
            "http://localhost:8000",
            "test-key",
            "test-model",
            "hello",
            "be helpful",
            null,
            Collections.emptyList()
        );

        JsonNode body = objectMapper.readTree(invokeBuildResponsesRequestBody(request));

        assertTrue(body.path("store").asBoolean());
    }

    @Test
    void responsesRequestBodyInjectsInstructionsIntoFirstTurnHistory() throws Exception {
        HermesResponseStreamRequest request = new HermesResponseStreamRequest(
            "http://localhost:8000",
            "test-key",
            "test-model",
            "hello",
            "render files with [file]name[/file]",
            null,
            List.of(new HermesChatMessage("user", "previous user message"))
        );

        JsonNode body = objectMapper.readTree(invokeBuildResponsesRequestBody(request));
        JsonNode history = body.path("conversation_history");

        assertEquals("render files with [file]name[/file]", body.path("instructions").asText());
        assertEquals("system", history.get(0).path("role").asText());
        assertEquals("render files with [file]name[/file]", history.get(0).path("content").asText());
        assertEquals("user", history.get(1).path("role").asText());
        assertEquals("previous user message", history.get(1).path("content").asText());
    }

    @Test
    void responsesRequestBodyKeepsInstructionsInEmptyFirstTurnHistory() throws Exception {
        HermesResponseStreamRequest request = new HermesResponseStreamRequest(
            "http://localhost:8000",
            "test-key",
            "test-model",
            "hello",
            "render files with [file]name[/file]",
            null,
            Collections.emptyList()
        );

        JsonNode body = objectMapper.readTree(invokeBuildResponsesRequestBody(request));
        JsonNode history = body.path("conversation_history");

        assertEquals("render files with [file]name[/file]", body.path("instructions").asText());
        assertEquals("system", history.get(0).path("role").asText());
        assertEquals("render files with [file]name[/file]", history.get(0).path("content").asText());
    }

    private String invokeBuildResponsesRequestBody(HermesResponseStreamRequest request) throws Exception {
        Method method = HermesAgentClient.class.getDeclaredMethod(
            "buildResponsesRequestBody",
            HermesResponseStreamRequest.class
        );
        method.setAccessible(true);
        return (String) method.invoke(client, request);
    }
}
