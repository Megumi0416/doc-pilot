package com.docpilot.infra.agent;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class AgentPromptTemplateRenderer {

    private static final Pattern PLACEHOLDER_PATTERN = Pattern.compile("\\{([A-Za-z][A-Za-z0-9_]*)}");

    public String render(String template, Context context) {
        String normalizedTemplate = normalize(template);
        if (normalizedTemplate == null) {
            return null;
        }

        Map<String, String> variables = context == null ? Map.of() : context.toVariables();
        Matcher matcher = PLACEHOLDER_PATTERN.matcher(normalizedTemplate);
        StringBuilder result = new StringBuilder();
        while (matcher.find()) {
            String key = matcher.group(1);
            String replacement = variables.get(key);
            matcher.appendReplacement(
                result,
                replacement == null ? Matcher.quoteReplacement(matcher.group()) : Matcher.quoteReplacement(replacement)
            );
        }
        matcher.appendTail(result);
        return result.toString();
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public record Context(
        Long userId,
        String username,
        Long conversationId,
        String agentName,
        String workspacePath,
        LocalDate date
    ) {

        private Map<String, String> toVariables() {
            Map<String, String> variables = new LinkedHashMap<>();
            putIfPresent(variables, "userId", userId == null ? null : String.valueOf(userId));
            putIfPresent(variables, "username", username);
            putIfPresent(variables, "conversationId", conversationId == null ? null : String.valueOf(conversationId));
            putIfPresent(variables, "agentName", agentName);
            putIfPresent(variables, "workspacePath", workspacePath);
            putIfPresent(variables, "date", date == null ? null : date.toString());
            return variables;
        }

        private void putIfPresent(Map<String, String> variables, String key, String value) {
            if (value != null && !value.isBlank()) {
                variables.put(key, value);
            }
        }
    }
}
