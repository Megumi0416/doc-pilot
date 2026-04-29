package com.docpilot.infra.agent;

public record HermesTokenUsage(
    Long inputTokens,
    Long outputTokens,
    Long totalTokens,
    Long cacheReadTokens,
    Long cacheWriteTokens,
    Long reasoningTokens
) {
    public boolean hasAnyToken() {
        return inputTokens != null
            || outputTokens != null
            || totalTokens != null
            || cacheReadTokens != null
            || cacheWriteTokens != null
            || reasoningTokens != null;
    }
}
