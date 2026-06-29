package com.docpilot.web.service.impl;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WorkspaceFileServiceImplTest {

    private final WorkspaceFileServiceImpl service = new WorkspaceFileServiceImpl(
        null,
        null,
        null,
        null,
        null
    );

    @Test
    void normalizeBaseUrlRemovesV1SuffixForHermesFileApi() throws Exception {
        assertEquals("http://127.0.0.1:8765", invokeNormalizeBaseUrl("http://127.0.0.1:8765/v1"));
        assertEquals("http://127.0.0.1:8765/proxy", invokeNormalizeBaseUrl("http://127.0.0.1:8765/proxy/v1/"));
    }

    @Test
    void buildMultipartBytesUsesHermesTargetPathField() throws Exception {
        MultipartFile file = new MockMultipartFile(
            "file",
            "hello.txt",
            "text/plain",
            "hello".getBytes(StandardCharsets.UTF_8)
        );

        String body = new String(
            invokeBuildMultipartBytes("boundary", "hello.txt", file, "/opt/workspace/web/1/2/uploads"),
            StandardCharsets.UTF_8
        );

        assertTrue(body.contains("name=\"target_path\""));
        assertFalse(body.contains("name=\"path\""));
        assertTrue(body.contains("/opt/workspace/web/1/2/uploads"));
    }

    private String invokeNormalizeBaseUrl(String baseUrl) throws Exception {
        Method method = WorkspaceFileServiceImpl.class.getDeclaredMethod("normalizeBaseUrl", String.class);
        method.setAccessible(true);
        return (String) method.invoke(service, baseUrl);
    }

    private byte[] invokeBuildMultipartBytes(
        String boundary,
        String fileName,
        MultipartFile file,
        String targetPath
    ) throws Exception {
        Method method = WorkspaceFileServiceImpl.class.getDeclaredMethod(
            "buildMultipartBytes",
            String.class,
            String.class,
            MultipartFile.class,
            String.class
        );
        method.setAccessible(true);
        return (byte[]) method.invoke(service, boundary, fileName, file, targetPath);
    }
}
