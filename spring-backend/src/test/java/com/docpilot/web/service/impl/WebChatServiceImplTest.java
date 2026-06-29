package com.docpilot.web.service.impl;

import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.infra.agent.HermesResponseStreamRequest;
import org.junit.jupiter.api.Test;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;

class WebChatServiceImplTest {

    @Test
    void streamRequestUsesCurrentRuntimeInstructionsInsteadOfStoredSnapshot() {
        AgentConversation conversation = new AgentConversation();
        conversation.setSystemPromptSnapshot("snapshot without current uploads");

        AgentInstance agentInstance = new AgentInstance();
        agentInstance.setBaseUrl("http://hermes.local");

        HermesResponseStreamRequest request = WebChatServiceImpl.buildStreamRequest(
            agentInstance,
            "secret",
            "gpt-5-mini",
            "user input",
            "runtime instructions with latest uploaded files",
            "resp_123",
            Collections.emptyList()
        );

        assertEquals("runtime instructions with latest uploaded files", request.instructions());
    }
}
