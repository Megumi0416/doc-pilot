package com.docpilot.infra.agent;

import java.util.List;

public record HermesResponseStreamRequest(
    String baseUrl,
    String apiKey,
    String model,
    String input,
    String instructions,
    String previousResponseId,
    List<HermesChatMessage> conversationHistory
) {
}
