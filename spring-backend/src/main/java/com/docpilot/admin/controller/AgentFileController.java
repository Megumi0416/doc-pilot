package com.docpilot.admin.controller;

import com.docpilot.common.BusinessException;
import com.docpilot.common.R;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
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

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/admin/agent/files")
@RequiredArgsConstructor
@Tag(name = "agent-files", description = "Agent 工作区文件传输接口")
public class AgentFileController {

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadAgentFile", summary = "上传文件到 Agent 工作区")
    public R<Map<String, Object>> upload(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "target_path", required = false, defaultValue = "") String targetPath,
        @RequestParam(value = "overwrite", required = false, defaultValue = "false") Boolean overwrite
    ) {
        AgentInstance instance = getEnabledAgentInstance(agentInstanceId);
        String workspaceRoot = requireWorkspacePath(instance);

        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件不能为空");
        }

        String originalFilename = requireText(file.getOriginalFilename(), "文件名不能为空");
        String safeTargetPath = sanitizePathSegment(targetPath);
        String safeFileName = sanitizeFileName(originalFilename);

        Path rootPath = Paths.get(workspaceRoot).normalize().toAbsolutePath();
        Path candidatePath;
        if (!safeTargetPath.isEmpty()) {
            candidatePath = rootPath.resolve(safeTargetPath).resolve(safeFileName);
        } else {
            candidatePath = rootPath.resolve(safeFileName);
        }
        Path resolvedPath = candidatePath.normalize().toAbsolutePath();

        // Path containment check
        String rootCanonical = rootPath.toString();
        String candidateCanonical = resolvedPath.toString();
        if (!candidateCanonical.startsWith(rootCanonical + File.separator)
            && !candidateCanonical.equals(rootCanonical)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径超出工作区范围");
        }

        if (Files.exists(resolvedPath) && !overwrite) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件已存在，请使用 overwrite 参数覆盖");
        }

        try {
            Files.createDirectories(resolvedPath.getParent());
        } catch (IOException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "创建目录失败");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, resolvedPath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件写入失败");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("filename", originalFilename);
        result.put("path", resolvedPath.toString());
        result.put("size", file.getSize());
        return R.ok(result);
    }

    @GetMapping("/download")
    @Operation(operationId = "downloadAgentFile", summary = "从 Agent 工作区下载文件")
    public ResponseEntity<InputStreamResource> download(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "path", required = false, defaultValue = "") String path,
        @RequestParam("file_name") String fileName
    ) {
        AgentInstance instance = getEnabledAgentInstance(agentInstanceId);
        String workspaceRoot = requireWorkspacePath(instance);

        String safeTargetPath = sanitizePathSegment(path);
        String safeFileName = sanitizeFileName(fileName);

        Path rootPath = Paths.get(workspaceRoot).normalize().toAbsolutePath();
        Path candidatePath;
        if (!safeTargetPath.isEmpty()) {
            candidatePath = rootPath.resolve(safeTargetPath).resolve(safeFileName);
        } else {
            candidatePath = rootPath.resolve(safeFileName);
        }
        Path resolvedPath = candidatePath.normalize().toAbsolutePath();

        String rootCanonical = rootPath.toString();
        String candidateCanonical = resolvedPath.toString();
        if (!candidateCanonical.startsWith(rootCanonical + File.separator)
            && !candidateCanonical.equals(rootCanonical)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径超出工作区范围");
        }

        if (!Files.exists(resolvedPath)) {
            throw new BusinessException(ResultCode.NOT_FOUND, "文件不存在");
        }
        if (!Files.isRegularFile(resolvedPath)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "目标不是文件");
        }

        try {
            FileInputStream fis = new FileInputStream(resolvedPath.toFile());
            String downloadFilename = resolvedPath.getFileName().toString();
            return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadFilename + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(Files.size(resolvedPath))
                .body(new InputStreamResource(fis));
        } catch (IOException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件读取失败");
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

    private String requireWorkspacePath(AgentInstance instance) {
        String workspacePath = instance.getWorkspacePath();
        if (workspacePath == null || workspacePath.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent 实例未配置工作目录路径");
        }
        return workspacePath;
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, message);
        }
        return value.trim();
    }

    private String sanitizePathSegment(String path) {
        if (path == null || path.isBlank()) {
            return "";
        }
        String normalized = path.replace('\\', '/');
        normalized = normalized.replaceAll("^/+", "").replaceAll("/+$", "");

        String[] parts = normalized.split("/");
        StringBuilder builder = new StringBuilder();
        for (String part : parts) {
            if (part.isBlank()) continue;
            String sanitized = part.replaceAll("[^a-zA-Z0-9_.\\-\\p{L}]", "-")
                .replaceAll("-+", "-");
            sanitized = sanitized.replaceAll("^-+", "").replaceAll("-+$", "");
            if (sanitized.isBlank()) continue;
            if (!builder.isEmpty()) builder.append('/');
            builder.append(sanitized);
        }
        return builder.toString();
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
