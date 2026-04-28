package com.docpilot.infra.llm;

public record LlmChatMessage(
    String role,
    String content
) {
}
