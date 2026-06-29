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

    @Test
    void appendsFileRenderingContractWithWorkspaceRelativePath() {
        String instructions = AgentDebugServiceImpl.appendDocPilotRuntimeInstructions(
            "你是文件助手。",
            "/opt/workspace/conversations/42",
            "/opt/workspace"
        );

        assertTrue(instructions.contains("你是文件助手。"));
        assertTrue(instructions.contains("DocPilot 文件渲染协议"));
        assertTrue(instructions.contains("[file]conversations/42/文件名.ext[/file]"));
        assertTrue(instructions.contains("相对于 /opt/workspace 的路径"));
    }

    @Test
    void runtimeInstructionsFallbackToFileContractWhenPromptBlank() {
        String instructions = AgentDebugServiceImpl.appendDocPilotRuntimeInstructions(
            " ",
            "/opt/workspace/conversations/42",
            "/opt/workspace"
        );

        assertTrue(instructions.startsWith("DocPilot 文件渲染协议"));
    }

    @Test
    void buildsRuntimeInputWithoutMutatingUserMessageContent() {
        String runtimeInput = AgentDebugServiceImpl.buildHermesRuntimeInput(
            "请创建 hello.txt",
            "/opt/workspace/conversations/42",
            "/opt/workspace"
        );

        assertTrue(runtimeInput.contains("请创建 hello.txt"));
        assertTrue(runtimeInput.contains("保存到当前会话工作目录 /opt/workspace/conversations/42"));
        assertTrue(runtimeInput.contains("[file]conversations/42/hello.txt[/file]"));
        assertTrue(runtimeInput.contains("不要把 /opt/workspace 写入 [file] 标签内"));
    }
}
