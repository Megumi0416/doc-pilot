package com.docpilot.domain.agent.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class AgentCreditCalculator {

    private static final BigDecimal TOKENS_PER_THOUSAND = BigDecimal.valueOf(1000);
    private static final int CREDIT_SCALE = 6;

    private AgentCreditCalculator() {
    }

    public static BigDecimal calculate(Long tokens, BigDecimal ratePer1k) {
        return BigDecimal.valueOf(tokens == null ? 0L : tokens)
            .multiply(ratePer1k == null ? BigDecimal.ZERO : ratePer1k)
            .divide(TOKENS_PER_THOUSAND, CREDIT_SCALE, RoundingMode.HALF_UP);
    }
}
