package com.docpilot.infra.llm;

import java.util.List;

public record LlmChatStreamRequest(
    String baseUrl,
    String apiKey,
    String model,
    String systemPrompt,
    Double temperature,
    LlmProtocolType protocolType,
    List<LlmChatMessage> messages
) {
}
