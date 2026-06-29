package com.docpilot.infra.agent;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class AgentPromptTemplateRendererTest {

    private final AgentPromptTemplateRenderer renderer = new AgentPromptTemplateRenderer();

    @Test
    void rendersKnownPlaceholdersAndKeepsUnknownPlaceholders() {
        AgentPromptTemplateRenderer.Context context = new AgentPromptTemplateRenderer.Context(
            12L,
            "megumi",
            34L,
            "Hermes",
            "/opt/workspace/conversations/34",
            LocalDate.of(2026, 6, 29)
        );

        String rendered = renderer.render(
            "用户={username}; 路径={workspacePath}; 会话={conversationId}; 未知={unknown}",
            context
        );

        assertEquals(
            "用户=megumi; 路径=/opt/workspace/conversations/34; 会话=34; 未知={unknown}",
            rendered
        );
    }

    @Test
    void blankTemplateRendersToNull() {
        assertNull(renderer.render("  ", null));
    }
}
