package com.docpilot.infra.agent;

public record HermesChatMessage(
    String role,
    String content
) {
}
