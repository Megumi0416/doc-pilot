package com.docpilot.infra.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.util.Collections;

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

    private String invokeBuildResponsesRequestBody(HermesResponseStreamRequest request) throws Exception {
        Method method = HermesAgentClient.class.getDeclaredMethod(
            "buildResponsesRequestBody",
            HermesResponseStreamRequest.class
        );
        method.setAccessible(true);
        return (String) method.invoke(client, request);
    }
}
