package com.docpilot.infra.agent;

import java.util.List;

public record HermesChatStreamRequest(
    String baseUrl,
    String apiKey,
    String model,
    List<HermesChatMessage> messages
) {
}
