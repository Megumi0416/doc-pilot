package com.docpilot.admin.service.impl;

import com.docpilot.domain.agent.model.entity.AgentConversation;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AgentDebugServiceImplTest {

    @Test
    void refreshesChangedPromptSnapshotBeforeFirstTurn() {
        AgentConversation conversation = new AgentConversation();
        conversation.setSystemPromptSnapshot("old prompt");
        conversation.setMessageCount(0);

        assertTrue(AgentDebugServiceImpl.shouldRefreshSystemPromptSnapshot(
            conversation,
            "new prompt",
            true
        ));
    }

    @Test
    void keepsPromptSnapshotAfterConversationStarted() {
        AgentConversation conversation = new AgentConversation();
        conversation.setSystemPromptSnapshot("old prompt");
        conversation.setMessageCount(2);

        assertFalse(AgentDebugServiceImpl.shouldRefreshSystemPromptSnapshot(
            conversation,
            "new prompt",
            false
        ));
    }
}
