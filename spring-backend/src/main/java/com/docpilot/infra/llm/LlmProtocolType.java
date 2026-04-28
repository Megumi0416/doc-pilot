package com.docpilot.infra.llm;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum LlmProtocolType {

    CHAT_COMPLETIONS("Chat Completions", "/v1/models", "/v1/chat/completions"),
    RESPONSES("Responses", "/v1/models", "/v1/responses");

    private final String label;
    private final String modelDiscoveryPath;
    private final String chatPath;
}
