package com.docpilot.infra.agent;

import java.math.BigDecimal;

public record HermesContextUsageReport(
    String rawJson,
    String responseStatus,
    HermesTokenUsage usage,
    HermesTokenUsage liveSessionUsage,
    HermesTokenUsage logicalSessionUsage,
    String liveSessionId,
    String logicalRootSessionId,
    String logicalTipSessionId,
    Integer compressionCount,
    Long contextLength,
    BigDecimal contextUsagePercent
) {
}
