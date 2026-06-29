package com.docpilot.infra.agent;

import com.docpilot.common.BusinessException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AgentWorkspacePathResolverTest {

    private final AgentWorkspacePathResolver resolver = new AgentWorkspacePathResolver();

    @Test
    void normalizeParentWorkspacePathFallsBackToDefaultAndTrimsSlashes() {
        assertEquals("/opt/workspace", resolver.normalizeParentWorkspacePath(null));
        assertEquals("/opt/workspace", resolver.normalizeParentWorkspacePath("   "));
        assertEquals("/data/workspace", resolver.normalizeParentWorkspacePath(" /data/workspace/// "));
        assertEquals("C:/workspace", resolver.normalizeParentWorkspacePath("C:\\workspace\\"));
    }

    @Test
    void buildWebConversationWorkspacePathUsesUserAndConversationIds() {
        assertEquals(
            "/opt/workspace/web/10001/90001",
            resolver.buildWebConversationWorkspacePath("/opt/workspace", 10001L, 90001L)
        );
    }

    @Test
    void normalizeRelativePathRejectsDangerousInput() {
        assertEquals("outputs/result.xlsx", resolver.normalizeRelativePath(" outputs\\result.xlsx "));
        assertThrows(BusinessException.class, () -> resolver.normalizeRelativePath("/opt/workspace/file.txt"));
        assertThrows(BusinessException.class, () -> resolver.normalizeRelativePath("../secret.txt"));
        assertThrows(BusinessException.class, () -> resolver.normalizeRelativePath("C:/secret.txt"));
        assertThrows(BusinessException.class, () -> resolver.normalizeRelativePath("outputs/\nattack.txt"));
    }

    @Test
    void buildHermesFilePathConvertsWorkspaceRelativePathToParentRelativePath() {
        assertEquals(
            "web/10001/90001/outputs/result.xlsx",
            resolver.buildHermesFilePath(
                "/opt/workspace",
                "/opt/workspace/web/10001/90001",
                "outputs/result.xlsx"
            )
        );
    }

    @Test
    void buildHermesAbsoluteFilePathKeepsWorkspaceAbsolutePath() {
        assertEquals(
            "/opt/workspace/web/10001/90001/outputs/result.xlsx",
            resolver.buildHermesAbsoluteFilePath(
                "/opt/workspace",
                "/opt/workspace/web/10001/90001",
                "outputs/result.xlsx"
            )
        );
    }
}
