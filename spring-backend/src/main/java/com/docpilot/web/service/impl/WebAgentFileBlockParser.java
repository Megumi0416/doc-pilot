package com.docpilot.web.service.impl;

import com.docpilot.common.BusinessException;
import com.docpilot.infra.agent.AgentWorkspacePathResolver;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class WebAgentFileBlockParser {

    private static final Pattern FILE_TAG_PATTERN = Pattern.compile("\\[file](.*?)\\[/file]", Pattern.DOTALL);

    private final AgentWorkspacePathResolver workspacePathResolver;

    public WebAgentFileBlockParser() {
        this(new AgentWorkspacePathResolver());
    }

    public WebAgentFileBlockParser(AgentWorkspacePathResolver workspacePathResolver) {
        this.workspacePathResolver = workspacePathResolver;
    }

    public List<FileBlock> parse(String content) {
        if (content == null || content.isBlank()) {
            return List.of();
        }
        Matcher matcher = FILE_TAG_PATTERN.matcher(content);
        List<FileBlock> blocks = new ArrayList<>();
        while (matcher.find()) {
            String rawPath = matcher.group(1);
            try {
                String filename = workspacePathResolver.normalizeRelativePath(rawPath);
                blocks.add(new FileBlock(filename, displayName(filename)));
            } catch (BusinessException ignored) {
                // Ignore unsafe model output instead of turning a completed response into an error.
            }
        }
        return blocks;
    }

    private String displayName(String filename) {
        int lastSlash = filename.lastIndexOf('/');
        return lastSlash < 0 ? filename : filename.substring(lastSlash + 1);
    }

    public record FileBlock(String filename, String displayName) {
    }
}
