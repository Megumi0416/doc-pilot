package com.docpilot.domain.agent.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AgentCreditCalculatorTest {

    @Test
    void treatsNullTokensAndNullRateAsZero() {
        assertEquals(
            new BigDecimal("0.000000"),
            AgentCreditCalculator.calculate(null, null)
        );
    }

    @Test
    void calculatesCreditsFromTokensAndRatePerThousand() {
        assertEquals(
            new BigDecimal("0.018450"),
            AgentCreditCalculator.calculate(123L, new BigDecimal("0.15"))
        );
    }

    @Test
    void roundsHalfUpToSixDecimalPlaces() {
        assertEquals(
            new BigDecimal("0.000005"),
            AgentCreditCalculator.calculate(1L, new BigDecimal("0.0045"))
        );
    }
}
