package com.docpilot.admin.controller;

import com.docpilot.common.BusinessException;
import org.junit.jupiter.api.Test;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AgentFileControllerTest {

    private final AgentFileController controller = new AgentFileController(null, null, null);

    @Test
    void sanitizeWorkspacePathPreservesAbsolutePath() throws Exception {
        assertEquals(
            "/opt/workspace/conversations/42",
            invokeSanitizeWorkspacePath("/opt/workspace/conversations/42/")
        );
    }

    @Test
    void sanitizeWorkspacePathRejectsParentTraversal() {
        InvocationTargetException exception = assertThrows(
            InvocationTargetException.class,
            () -> invokeSanitizeWorkspacePath("/opt/workspace/../42")
        );

        assertInstanceOf(BusinessException.class, exception.getCause());
    }

    private String invokeSanitizeWorkspacePath(String path) throws Exception {
        Method method = AgentFileController.class.getDeclaredMethod("sanitizeWorkspacePath", String.class);
        method.setAccessible(true);
        return (String) method.invoke(controller, path);
    }
}
