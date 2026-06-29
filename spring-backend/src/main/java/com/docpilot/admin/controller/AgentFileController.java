package com.docpilot.admin.controller;

import com.docpilot.admin.util.SecurityUtils;
import com.docpilot.common.BusinessException;
import com.docpilot.common.R;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentConversationMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 文件传输代理接口，将文件上传/下载请求转发到 Hermes 远端 /api/files 端点。
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/agent/files")
@RequiredArgsConstructor
@Tag(name = "agent-files", description = "Agent 工作区文件传输接口（转发到 Hermes）")
public class AgentFileController {

    private static final String OWNER_TYPE_ADMIN = "ADMIN";
    private static final Duration HTTP_TIMEOUT = Duration.ofMinutes(5);
    private static final String DEFAULT_PARENT_WORKSPACE_PATH = "/opt/workspace";

    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentConversationMapper agentConversationMapper;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadAgentFile", summary = "上传文件到 Hermes Agent 工作区")
    public R<Map<String, Object>> upload(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "conversationId", required = false) Long conversationId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "target_path", required = false, defaultValue = "") String targetPath,
        @RequestParam(value = "overwrite", required = false, defaultValue = "false") Boolean overwrite
    ) {
        AgentInstance instance = getEnabledAgentInstance(agentInstanceId);
        String baseUrl = requireBaseUrl(instance);
        String apiKey = agentApiKeyCipher.decrypt(instance.getApiKeyCipher());

        // Sanitize path and filename
        String safeTargetPath = resolveWorkspacePath(instance, conversationId, targetPath);
        String safeFileName = sanitizeFileName(file.getOriginalFilename());

        // Build multipart request to Hermes
        String normalizedUrl = normalizeBaseUrl(baseUrl);
        String uri = normalizedUrl + "/api/files";
        String boundary = "----DocPilotFormBoundary" + System.currentTimeMillis();

        try {
            HttpRequest request = HttpRequest.newBuilder(new URI(uri))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .header("Authorization", "Bearer " + (apiKey.startsWith("Bearer ") ? apiKey.substring(7).trim() : apiKey.trim()))
                .timeout(HTTP_TIMEOUT)
                .POST(buildMultipartBody(boundary, safeFileName, file, safeTargetPath, overwrite))
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Hermes 上传失败: " + response.body());
            }

            // Parse Hermes response
            Map<String, Object> result = new LinkedHashMap<>();
            String body = response.body();
            // Simple JSON parsing for known fields
            result.put("filename", extractJsonString(body, "filename"));
            result.put("path", extractJsonString(body, "path"));
            result.put("file_id", extractJsonString(body, "file_id"));
            result.put("size", extractJsonNumber(body, "size"));
            return R.ok(result);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件上传失败: " + e.getMessage());
        }
    }

    @GetMapping("/download")
    @Operation(operationId = "downloadAgentFile", summary = "从 Hermes Agent 工作区下载文件")
    public ResponseEntity<InputStreamResource> download(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "conversationId", required = false) Long conversationId,
        @RequestParam(value = "path", required = false, defaultValue = "") String path,
        @RequestParam("file_name") String fileName
    ) {
        AgentInstance instance = getEnabledAgentInstance(agentInstanceId);
        String baseUrl = requireBaseUrl(instance);
        String apiKey = agentApiKeyCipher.decrypt(instance.getApiKeyCipher());

        String safePath = resolveWorkspacePath(instance, conversationId, path);
        String safeFileName = sanitizeFileName(fileName);

        String normalizedUrl = normalizeBaseUrl(baseUrl);
        String uri = normalizedUrl + "/api/files?file_name=" + URLEncoder.encode(safeFileName, StandardCharsets.UTF_8);
        if (!safePath.isEmpty()) {
            uri += "&path=" + URLEncoder.encode(safePath, StandardCharsets.UTF_8);
        }

        try {
            HttpRequest request = HttpRequest.newBuilder(new URI(uri))
                .header("Authorization", "Bearer " + (apiKey.startsWith("Bearer ") ? apiKey.substring(7).trim() : apiKey.trim()))
                .timeout(HTTP_TIMEOUT)
                .GET()
                .build();

            HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String body = new String(response.body().readAllBytes(), StandardCharsets.UTF_8);
                throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Hermes 下载失败: " + body);
            }

            return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + safeFileName + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_LENGTH, response.headers().firstValue("content-length").orElse("-1"))
                .body(new InputStreamResource(response.body()));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件下载失败: " + e.getMessage());
        }
    }

    // ========== Helpers ==========

    private HttpRequest.BodyPublisher buildMultipartBody(String boundary, String fileName, MultipartFile file,
                                                          String targetPath, boolean overwrite) throws IOException {
        return HttpRequest.BodyPublishers.ofByteArray(buildMultipartBytes(boundary, fileName, file, targetPath, overwrite));
    }

    private byte[] buildMultipartBytes(String boundary, String fileName, MultipartFile file,
                                        String targetPath, boolean overwrite) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        String lineEnd = "\r\n";
        String twoHyphens = "--";

        // File field
        baos.write((twoHyphens + boundary + lineEnd).getBytes());
        baos.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"" + lineEnd).getBytes());
        baos.write(("Content-Type: " + (file.getContentType() != null ? file.getContentType() : "application/octet-stream") + lineEnd).getBytes());
        baos.write(lineEnd.getBytes());
        baos.write(file.getBytes());
        baos.write(lineEnd.getBytes());

        // target_path field
        baos.write((twoHyphens + boundary + lineEnd).getBytes());
        baos.write(("Content-Disposition: form-data; name=\"target_path\"" + lineEnd).getBytes());
        baos.write(lineEnd.getBytes());
        baos.write((targetPath + lineEnd).getBytes());

        // overwrite field
        baos.write((twoHyphens + boundary + lineEnd).getBytes());
        baos.write(("Content-Disposition: form-data; name=\"overwrite\"" + lineEnd).getBytes());
        baos.write(lineEnd.getBytes());
        baos.write(((overwrite ? "true" : "false") + lineEnd).getBytes());

        // Closing boundary
        baos.write((twoHyphens + boundary + twoHyphens + lineEnd).getBytes());

        return baos.toByteArray();
    }

    private String extractJsonString(String json, String key) {
        int idx = json.indexOf("\"" + key + "\"");
        if (idx == -1) return null;
        int colonIdx = json.indexOf(':', idx);
        if (colonIdx == -1) return null;
        int valueStart = json.indexOf('"', colonIdx);
        if (valueStart == -1) return null;
        int valueEnd = json.indexOf('"', valueStart + 1);
        if (valueEnd == -1) return null;
        return json.substring(valueStart + 1, valueEnd);
    }

    private Number extractJsonNumber(String json, String key) {
        int idx = json.indexOf("\"" + key + "\"");
        if (idx == -1) return 0;
        int colonIdx = json.indexOf(':', idx);
        if (colonIdx == -1) return 0;
        int start = colonIdx + 1;
        while (start < json.length() && (json.charAt(start) == ' ' || json.charAt(start) == '\t')) start++;
        int end = start;
        while (end < json.length() && (Character.isDigit(json.charAt(end)) || json.charAt(end) == '.')) end++;
        if (end == start) return 0;
        String numStr = json.substring(start, end);
        try {
            if (numStr.contains(".")) return Double.parseDouble(numStr);
            return Long.parseLong(numStr);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private AgentInstance getEnabledAgentInstance(Long id) {
        if (id == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例ID不能为空");
        }
        AgentInstance instance = agentInstanceMapper.selectById(id);
        if (instance == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent 实例不存在");
        }
        if (!Boolean.TRUE.equals(instance.getEnabled())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例未启用");
        }
        return instance;
    }

    private String requireBaseUrl(AgentInstance instance) {
        String baseUrl = instance.getBaseUrl();
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例未配置 API 地址");
        }
        return baseUrl;
    }

    private String resolveWorkspacePath(AgentInstance instance, Long conversationId, String fallbackPath) {
        if (conversationId == null) {
            return sanitizeWorkspacePath(fallbackPath);
        }
        Long adminUserId = requireCurrentAdminUserId();
        AgentConversation conversation = agentConversationMapper.selectById(conversationId);
        if (conversation == null || conversation.getIsDeleted() != null && conversation.getIsDeleted() == 1) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent 会话不存在");
        }
        if (!OWNER_TYPE_ADMIN.equals(conversation.getOwnerType()) || !adminUserId.equals(conversation.getOwnerId())) {
            throw new BusinessException(ResultCode.NOT_FOUND, "Agent 会话不存在");
        }
        if (conversation.getAgentInstanceId() != null && !conversation.getAgentInstanceId().equals(instance.getId())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 会话不属于当前实例");
        }
        String workspacePath = conversation.getWorkspacePath();
        if (workspacePath == null || workspacePath.isBlank()) {
            workspacePath = normalizeParentWorkspacePath(instance.getWorkspacePath()) + "/conversations/" + conversationId;
            conversation.setWorkspacePath(workspacePath);
            agentConversationMapper.updateById(conversation);
        }
        return sanitizeWorkspacePath(workspacePath);
    }

    private String normalizeParentWorkspacePath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return DEFAULT_PARENT_WORKSPACE_PATH;
        }
        String normalized = rawPath.replace('\\', '/').replaceAll("/+$", "");
        return normalized.isBlank() ? DEFAULT_PARENT_WORKSPACE_PATH : normalized;
    }

    private Long requireCurrentAdminUserId() {
        Long adminUserId = SecurityUtils.getCurrentUserId();
        if (adminUserId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        return adminUserId;
    }

    private String normalizeBaseUrl(String rawBaseUrl) {
        String trimmed = rawBaseUrl.trim();
        if (trimmed.endsWith("/")) trimmed = trimmed.substring(0, trimmed.length() - 1);
        if (trimmed.endsWith("/v1")) trimmed = trimmed.substring(0, trimmed.length() - 3);
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) trimmed = "http://" + trimmed;
        return trimmed;
    }

    private String sanitizeWorkspacePath(String path) {
        if (path == null || path.isBlank()) return "";
        String normalized = path.replace('\\', '/').replaceAll("/+$", "");
        boolean absolute = normalized.startsWith("/");
        normalized = normalized.replaceAll("^/+", "");
        String[] parts = normalized.split("/");
        StringBuilder builder = new StringBuilder();
        for (String part : parts) {
            if (part.isBlank()) continue;
            if ("..".equals(part)) {
                throw new BusinessException(ResultCode.PARAM_ERROR, "工作路径不能包含 '..'");
            }
            String sanitized = part.replaceAll("[^a-zA-Z0-9_.\\-\\p{L}]", "-").replaceAll("-+", "-");
            sanitized = sanitized.replaceAll("^-+", "").replaceAll("-+$", "");
            if (sanitized.isBlank()) continue;
            if (!builder.isEmpty()) builder.append('/');
            builder.append(sanitized);
        }
        if (builder.isEmpty()) {
            return absolute ? "/" : "";
        }
        return absolute ? "/" + builder : builder.toString();
    }

    private String sanitizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件名不能为空");
        }
        if (fileName.contains("\0") || fileName.contains("/") || fileName.contains("\\")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件名不合法");
        }
        return fileName;
    }
}
