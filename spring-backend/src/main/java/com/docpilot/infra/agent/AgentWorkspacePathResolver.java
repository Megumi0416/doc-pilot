package com.docpilot.infra.agent;

import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

@Component
public class AgentWorkspacePathResolver {

    public static final String DEFAULT_PARENT_WORKSPACE_PATH = "/opt/workspace";

    private static final Pattern WINDOWS_DRIVE_PATH = Pattern.compile("^[A-Za-z]:[/\\\\].*");
    private static final Pattern CONTROL_CHARACTERS = Pattern.compile("[\\p{Cntrl}]");

    public String normalizeParentWorkspacePath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return DEFAULT_PARENT_WORKSPACE_PATH;
        }
        String normalized = rawPath.trim().replace('\\', '/').replaceAll("/+$", "");
        return normalized.isBlank() ? DEFAULT_PARENT_WORKSPACE_PATH : normalized;
    }

    public String buildWebConversationWorkspacePath(String parentWorkspacePath, Long userId, Long conversationId) {
        if (userId == null || conversationId == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "用户ID和会话ID不能为空");
        }
        return normalizeParentWorkspacePath(parentWorkspacePath)
            + "/web/"
            + userId
            + "/"
            + conversationId;
    }

    public String normalizeRelativePath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径不能为空");
        }
        String normalized = rawPath.trim().replace('\\', '/');
        if (CONTROL_CHARACTERS.matcher(normalized).find()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径包含非法控制字符");
        }
        if (normalized.startsWith("/") || WINDOWS_DRIVE_PATH.matcher(normalized).matches()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径必须是当前工作区相对路径");
        }
        String[] parts = normalized.split("/");
        StringBuilder builder = new StringBuilder();
        for (String part : parts) {
            if (part == null || part.isBlank() || ".".equals(part) || "..".equals(part)) {
                throw new BusinessException(ResultCode.PARAM_ERROR, "文件路径不合法");
            }
            if (!builder.isEmpty()) {
                builder.append('/');
            }
            builder.append(part);
        }
        return builder.toString();
    }

    public String buildHermesFilePath(String parentWorkspacePath, String workspacePath, String relativePath) {
        String normalizedParent = trimTrailingSlash(normalizeParentWorkspacePath(parentWorkspacePath));
        String normalizedWorkspace = trimTrailingSlash(normalizeWorkspacePath(workspacePath));
        String normalizedRelativePath = normalizeRelativePath(relativePath);
        if (!normalizedWorkspace.equals(normalizedParent)
            && !normalizedWorkspace.startsWith(normalizedParent + "/")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "会话工作路径不属于默认父工作路径");
        }
        String workspaceRelativePrefix = normalizedWorkspace.equals(normalizedParent)
            ? ""
            : normalizedWorkspace.substring(normalizedParent.length() + 1);
        if (workspaceRelativePrefix.isBlank()) {
            return normalizedRelativePath;
        }
        return workspaceRelativePrefix + "/" + normalizedRelativePath;
    }

    public String buildHermesAbsoluteFilePath(String parentWorkspacePath, String workspacePath, String relativePath) {
        String normalizedParent = trimTrailingSlash(normalizeParentWorkspacePath(parentWorkspacePath));
        String normalizedWorkspace = trimTrailingSlash(normalizeWorkspacePath(workspacePath));
        String normalizedRelativePath = normalizeRelativePath(relativePath);
        if (!normalizedWorkspace.equals(normalizedParent)
            && !normalizedWorkspace.startsWith(normalizedParent + "/")) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "会话工作路径不属于默认父工作路径");
        }
        return normalizedWorkspace + "/" + normalizedRelativePath;
    }

    private String normalizeWorkspacePath(String workspacePath) {
        if (workspacePath == null || workspacePath.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "会话工作路径不能为空");
        }
        return workspacePath.trim().replace('\\', '/').replaceAll("/+$", "");
    }

    private String trimTrailingSlash(String value) {
        return value == null ? null : value.replace('\\', '/').replaceAll("/+$", "");
    }
}
