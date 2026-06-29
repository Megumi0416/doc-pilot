package com.docpilot.web.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentConversationMapper;
import com.docpilot.domain.agent.mapper.AgentFileMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentFile;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.AgentWorkspacePathResolver;
import com.docpilot.web.model.vo.workspace.WorkspaceFileUploadVO;
import com.docpilot.web.model.vo.workspace.WorkspaceFileVO;
import com.docpilot.web.security.WebSecurityUtils;
import com.docpilot.web.service.WorkspaceFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WorkspaceFileServiceImpl implements WorkspaceFileService {

    private static final String OWNER_TYPE_WEB = "WEB";
    private static final String SCENE_WEB_WORKSPACE = "WEB_WORKSPACE";
    private static final String FILE_ROLE_UPLOAD = "UPLOAD";
    private static final Duration HTTP_TIMEOUT = Duration.ofMinutes(5);

    @Value("${workspace.max-file-size:104857600}")
    private long maxFileSize;

    private final AgentInstanceMapper agentInstanceMapper;
    private final AgentConversationMapper agentConversationMapper;
    private final AgentFileMapper agentFileMapper;
    private final AgentApiKeyCipher agentApiKeyCipher;
    private final AgentWorkspacePathResolver workspacePathResolver;
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    @Override
    public List<WorkspaceFileVO> listFiles(String conversationId) {
        Long userId = requireCurrentUserId();
        Long parsedConversationId = parseId(conversationId, "会话ID");
        getOwnedConversation(parsedConversationId, userId);

        return agentFileMapper.selectList(new LambdaQueryWrapper<AgentFile>()
                .eq(AgentFile::getConversationId, parsedConversationId)
                .eq(AgentFile::getOwnerType, OWNER_TYPE_WEB)
                .eq(AgentFile::getOwnerId, userId)
                .orderByDesc(AgentFile::getCreateTime))
            .stream()
            .map(this::toFileVO)
            .toList();
    }

    @Override
    public WorkspaceFileUploadVO uploadFile(String conversationId, MultipartFile file) {
        Long userId = requireCurrentUserId();
        AgentConversation conversation = getOwnedConversation(parseId(conversationId, "会话ID"), userId);
        AgentInstance instance = getConversationAgentInstance(conversation);
        ensureWorkspacePath(conversation, instance, userId);

        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件不能为空");
        }
        if (file.getSize() > maxFileSize) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件大小不能超过 100MB");
        }

        String originalName = requireFileName(file.getOriginalFilename());
        String storedName = buildStoredName(originalName);
        String relativePath = workspacePathResolver.normalizeRelativePath("uploads/" + storedName);
        String hermesPath = workspacePathResolver.buildHermesAbsoluteFilePath(
            instance.getWorkspacePath(),
            conversation.getWorkspacePath(),
            "uploads"
        );
        uploadToHermes(instance, file, storedName, hermesPath);

        AgentFile record = new AgentFile();
        record.setConversationId(conversation.getId());
        record.setOwnerType(OWNER_TYPE_WEB);
        record.setOwnerId(userId);
        record.setFileRole(FILE_ROLE_UPLOAD);
        record.setOriginalName(originalName);
        record.setStoredName(storedName);
        record.setRelativePath(relativePath);
        record.setMimeType(file.getContentType());
        record.setSizeBytes(file.getSize());
        agentFileMapper.insert(record);

        WorkspaceFileUploadVO vo = new WorkspaceFileUploadVO();
        vo.setId(record.getId());
        vo.setDisplayName(originalName);
        vo.setRelativePath(relativePath);
        vo.setMimeType(file.getContentType());
        vo.setSize(file.getSize());
        return vo;
    }

    @Override
    public ResponseEntity<InputStreamResource> downloadFile(String conversationId, String filename) {
        Long userId = requireCurrentUserId();
        AgentConversation conversation = getOwnedConversation(parseId(conversationId, "会话ID"), userId);
        AgentInstance instance = getConversationAgentInstance(conversation);
        ensureWorkspacePath(conversation, instance, userId);

        String relativePath = workspacePathResolver.normalizeRelativePath(filename);
        String hermesFilePath = workspacePathResolver.buildHermesAbsoluteFilePath(
            instance.getWorkspacePath(),
            conversation.getWorkspacePath(),
            relativePath
        );
        String directoryPath = directoryPath(hermesFilePath);
        String fileName = fileName(hermesFilePath);
        HttpResponse<InputStream> response = downloadFromHermes(instance, directoryPath, fileName);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName(relativePath) + "\"")
            .contentType(MediaType.APPLICATION_OCTET_STREAM)
            .header(HttpHeaders.CONTENT_LENGTH, response.headers().firstValue("content-length").orElse("-1"))
            .body(new InputStreamResource(response.body()));
    }

    private WorkspaceFileVO toFileVO(AgentFile file) {
        WorkspaceFileVO vo = new WorkspaceFileVO();
        vo.setId(file.getId());
        vo.setFileRole(file.getFileRole());
        vo.setDisplayName(resolveDisplayName(file));
        vo.setRelativePath(file.getRelativePath());
        vo.setMimeType(file.getMimeType());
        vo.setSize(file.getSizeBytes());
        vo.setSourceMessageId(file.getSourceMessageId());
        vo.setCreateTime(file.getCreateTime());
        return vo;
    }

    private String resolveDisplayName(AgentFile file) {
        if (file.getOriginalName() != null && !file.getOriginalName().isBlank()) {
            return file.getOriginalName();
        }
        return fileName(file.getRelativePath());
    }

    private AgentConversation getOwnedConversation(Long id, Long userId) {
        AgentConversation conversation = agentConversationMapper.selectById(id);
        if (conversation == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在");
        }
        if (!OWNER_TYPE_WEB.equals(conversation.getOwnerType()) || !userId.equals(conversation.getOwnerId())) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在");
        }
        if (!SCENE_WEB_WORKSPACE.equals(conversation.getScene())) {
            throw new BusinessException(ResultCode.NOT_FOUND, "会话不存在");
        }
        return conversation;
    }

    private AgentInstance getDefaultWebAgentInstance() {
        AgentInstance instance = agentInstanceMapper.selectOne(new LambdaQueryWrapper<AgentInstance>()
            .eq(AgentInstance::getEnabled, Boolean.TRUE)
            .eq(AgentInstance::getWebEnabled, Boolean.TRUE)
            .orderByDesc(AgentInstance::getWebDefault)
            .orderByAsc(AgentInstance::getSortOrder)
            .orderByAsc(AgentInstance::getId)
            .last("limit 1"));
        if (instance == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "当前文档助手暂不可用，请稍后再试");
        }
        return instance;
    }

    private AgentInstance getConversationAgentInstance(AgentConversation conversation) {
        if (conversation.getAgentInstanceId() == null) {
            return getDefaultWebAgentInstance();
        }
        AgentInstance instance = agentInstanceMapper.selectById(conversation.getAgentInstanceId());
        if (instance == null || !Boolean.TRUE.equals(instance.getEnabled()) || !Boolean.TRUE.equals(instance.getWebEnabled())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "当前会话使用的文档助手暂不可用，请稍后再试");
        }
        return instance;
    }

    private void ensureWorkspacePath(AgentConversation conversation, AgentInstance instance, Long userId) {
        if (conversation.getWorkspacePath() != null && !conversation.getWorkspacePath().isBlank()) {
            return;
        }
        conversation.setWorkspacePath(workspacePathResolver.buildWebConversationWorkspacePath(
            instance.getWorkspacePath(),
            userId,
            conversation.getId()
        ));
        agentConversationMapper.updateById(conversation);
    }

    private void uploadToHermes(AgentInstance instance, MultipartFile file, String safeFileName, String targetPath) {
        String uri = normalizeBaseUrl(instance.getBaseUrl()) + "/api/files";
        String boundary = "----DocPilotFormBoundary" + System.currentTimeMillis();
        try {
            HttpRequest request = HttpRequest.newBuilder(new URI(uri))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .header("Authorization", bearerAuth(instance))
                .timeout(HTTP_TIMEOUT)
                .POST(HttpRequest.BodyPublishers.ofByteArray(buildMultipartBytes(boundary, safeFileName, file, targetPath)))
                .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Hermes 上传失败: " + response.body());
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件上传失败: " + e.getMessage());
        }
    }

    private HttpResponse<InputStream> downloadFromHermes(AgentInstance instance, String path, String fileName) {
        String uri = normalizeBaseUrl(instance.getBaseUrl())
            + "/api/files?file_name="
            + URLEncoder.encode(fileName, StandardCharsets.UTF_8);
        if (path != null && !path.isBlank()) {
            uri += "&path=" + URLEncoder.encode(path, StandardCharsets.UTF_8);
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(new URI(uri))
                .header("Authorization", bearerAuth(instance))
                .timeout(HTTP_TIMEOUT)
                .GET()
                .build();
            HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String body = new String(response.body().readAllBytes(), StandardCharsets.UTF_8);
                throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Hermes 下载失败: " + body);
            }
            return response;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件下载失败: " + e.getMessage());
        }
    }

    private byte[] buildMultipartBytes(String boundary, String fileName, MultipartFile file, String targetPath) throws IOException {
        String lineEnd = "\r\n";
        String twoHyphens = "--";
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        baos.write((twoHyphens + boundary + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"" + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(("Content-Type: " + MediaType.APPLICATION_OCTET_STREAM_VALUE + lineEnd + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(file.getBytes());
        baos.write(lineEnd.getBytes(StandardCharsets.UTF_8));
        baos.write((twoHyphens + boundary + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(("Content-Disposition: form-data; name=\"target_path\"" + lineEnd + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write((targetPath + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write((twoHyphens + boundary + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(("Content-Disposition: form-data; name=\"overwrite\"" + lineEnd + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write(("false" + lineEnd).getBytes(StandardCharsets.UTF_8));
        baos.write((twoHyphens + boundary + twoHyphens + lineEnd).getBytes(StandardCharsets.UTF_8));
        return baos.toByteArray();
    }

    private Long requireCurrentUserId() {
        Long userId = WebSecurityUtils.getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "请先登录");
        }
        return userId;
    }

    private Long parseId(String rawId, String fieldName) {
        try {
            return Long.parseLong(rawId);
        } catch (Exception e) {
            throw new BusinessException(ResultCode.PARAM_ERROR, fieldName + "格式错误");
        }
    }

    private String requireFileName(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件名不能为空");
        }
        String normalized = originalFilename.replace('\\', '/');
        int lastSlash = normalized.lastIndexOf('/');
        String fileName = lastSlash < 0 ? normalized : normalized.substring(lastSlash + 1);
        if (fileName.isBlank() || fileName.contains("\0")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件名不合法");
        }
        return fileName;
    }

    private String buildStoredName(String originalName) {
        String extension = "";
        int dotIndex = originalName.lastIndexOf('.');
        if (dotIndex >= 0 && dotIndex < originalName.length() - 1) {
            extension = originalName.substring(dotIndex).replaceAll("[^a-zA-Z0-9.]", "");
        }
        return UUID.randomUUID().toString().replace("-", "") + extension;
    }

    private String bearerAuth(AgentInstance instance) {
        String apiKey = agentApiKeyCipher.decrypt(instance.getApiKeyCipher());
        return "Bearer " + (apiKey.startsWith("Bearer ") ? apiKey.substring(7).trim() : apiKey.trim());
    }

    private String normalizeBaseUrl(String rawBaseUrl) {
        String trimmed = rawBaseUrl.trim();
        if (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        if (trimmed.equalsIgnoreCase("/v1")) {
            return "";
        }
        if (trimmed.toLowerCase().endsWith("/v1")) {
            trimmed = trimmed.substring(0, trimmed.length() - 3);
        }
        return trimmed;
    }

    private String directoryPath(String path) {
        int slashIndex = path.lastIndexOf('/');
        return slashIndex < 0 ? "" : path.substring(0, slashIndex);
    }

    private String fileName(String path) {
        int slashIndex = path.lastIndexOf('/');
        return slashIndex < 0 ? path : path.substring(slashIndex + 1);
    }
}
