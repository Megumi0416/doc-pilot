package com.docpilot.web.service.impl;

import com.docpilot.domain.agent.mapper.AgentResponseUsageMapper;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import com.docpilot.domain.credit.mapper.CreditTransactionMapper;
import com.docpilot.domain.credit.mapper.UserCreditMapper;
import com.docpilot.domain.credit.model.entity.CreditTransaction;
import com.docpilot.domain.credit.model.entity.UserCredit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class WebAgentCreditBillingServiceImplTest {

    private UserCreditMapper userCreditMapper;
    private CreditTransactionMapper creditTransactionMapper;
    private AgentResponseUsageMapper agentResponseUsageMapper;
    private WebAgentCreditBillingServiceImpl service;

    @BeforeEach
    void setUp() {
        userCreditMapper = mock(UserCreditMapper.class);
        creditTransactionMapper = mock(CreditTransactionMapper.class);
        agentResponseUsageMapper = mock(AgentResponseUsageMapper.class);
        service = new WebAgentCreditBillingServiceImpl(
            userCreditMapper,
            creditTransactionMapper,
            agentResponseUsageMapper
        );
    }

    @Test
    void normalizePositiveCreditsKeepsFractionalCredits() {
        assertEquals(new BigDecimal("1.00"), WebAgentCreditBillingServiceImpl.normalizePositiveCredits(new BigDecimal("1.00")));
        assertEquals(new BigDecimal("1.01"), WebAgentCreditBillingServiceImpl.normalizePositiveCredits(new BigDecimal("1.01")));
        assertEquals(BigDecimal.ZERO, WebAgentCreditBillingServiceImpl.normalizePositiveCredits(BigDecimal.ZERO));
        assertEquals(BigDecimal.ZERO, WebAgentCreditBillingServiceImpl.normalizePositiveCredits(new BigDecimal("-0.01")));
    }

    @Test
    void completeUsageBillsExactDecimalAmountAndWritesAgentConsumeTransaction() {
        when(creditTransactionMapper.selectCount(any())).thenReturn(0L);
        when(userCreditMapper.selectByUserIdForUpdate(10001L)).thenReturn(userCredit("10.00", "3.00"));

        service.billCompleteUsage(completeUsage(new BigDecimal("1.01")));

        ArgumentCaptor<UserCredit> creditCaptor = ArgumentCaptor.forClass(UserCredit.class);
        verify(userCreditMapper).updateById(creditCaptor.capture());
        UserCredit updatedCredit = creditCaptor.getValue();
        assertEquals(new BigDecimal("8.99"), updatedCredit.getBalance());
        assertEquals(new BigDecimal("4.01"), updatedCredit.getTotalSpent());

        ArgumentCaptor<CreditTransaction> transactionCaptor = ArgumentCaptor.forClass(CreditTransaction.class);
        verify(creditTransactionMapper).insert(transactionCaptor.capture());
        CreditTransaction transaction = transactionCaptor.getValue();
        assertEquals(10001L, transaction.getUserId());
        assertEquals("consume", transaction.getType());
        assertEquals(new BigDecimal("-1.01"), transaction.getAmount());
        assertEquals(new BigDecimal("10.00"), transaction.getBalanceBefore());
        assertEquals(new BigDecimal("8.99"), transaction.getBalanceAfter());
        assertEquals("agent", transaction.getSource());
        assertEquals("resp_123", transaction.getReferenceId());
        assertEquals("Agent对话消费", transaction.getDescription());

        ArgumentCaptor<AgentResponseUsage> usageCaptor = ArgumentCaptor.forClass(AgentResponseUsage.class);
        verify(agentResponseUsageMapper).updateById(usageCaptor.capture());
        assertEquals("BILLED", usageCaptor.getValue().getBillingStatus());
        assertNotNull(usageCaptor.getValue().getBilledAt());
    }

    @Test
    void partialUsageDoesNotBill() {
        AgentResponseUsage usage = completeUsage(new BigDecimal("9.99"));
        usage.setUsageStatus("PARTIAL");

        service.billCompleteUsage(usage);

        verifyNoInteractions(userCreditMapper);
        verifyNoInteractions(creditTransactionMapper);
        verifyNoInteractions(agentResponseUsageMapper);
    }

    @Test
    void duplicateReferenceDoesNotDeductAgain() {
        when(creditTransactionMapper.selectCount(any())).thenReturn(1L);

        service.billCompleteUsage(completeUsage(new BigDecimal("2.00")));

        verify(userCreditMapper, never()).selectByUserIdForUpdate(any());
        verify(userCreditMapper, never()).updateById(any());
        verify(creditTransactionMapper, never()).insert(any());

        ArgumentCaptor<AgentResponseUsage> usageCaptor = ArgumentCaptor.forClass(AgentResponseUsage.class);
        verify(agentResponseUsageMapper).updateById(usageCaptor.capture());
        assertEquals("BILLED", usageCaptor.getValue().getBillingStatus());
    }

    @Test
    void idempotencyReferenceIdsIncludeResponseAssistantMessageAndUsageIds() {
        AgentResponseUsage usage = completeUsage(new BigDecimal("2.00"));

        List<String> referenceIds = WebAgentCreditBillingServiceImpl.resolveIdempotencyReferenceIds(usage);

        assertEquals(List.of("resp_123", "30002", "90001"), referenceIds);
    }

    @Test
    void insufficientBalanceMarksBillingFailedAndDoesNotInsertTransaction() {
        when(creditTransactionMapper.selectCount(any())).thenReturn(0L);
        when(userCreditMapper.selectByUserIdForUpdate(10001L)).thenReturn(userCredit("1.00", "0"));

        service.billCompleteUsage(completeUsage(new BigDecimal("1.01")));

        verify(userCreditMapper, never()).updateById(any());
        verify(creditTransactionMapper, never()).insert(any());

        ArgumentCaptor<AgentResponseUsage> usageCaptor = ArgumentCaptor.forClass(AgentResponseUsage.class);
        verify(agentResponseUsageMapper).updateById(usageCaptor.capture());
        assertEquals("FAILED", usageCaptor.getValue().getBillingStatus());
    }

    @Test
    void nonPositiveCreditsAreIgnored() {
        service.billCompleteUsage(completeUsage(BigDecimal.ZERO));

        verifyNoInteractions(userCreditMapper);
        verifyNoInteractions(creditTransactionMapper);

        ArgumentCaptor<AgentResponseUsage> usageCaptor = ArgumentCaptor.forClass(AgentResponseUsage.class);
        verify(agentResponseUsageMapper).updateById(usageCaptor.capture());
        assertEquals("IGNORED", usageCaptor.getValue().getBillingStatus());
    }

    private AgentResponseUsage completeUsage(BigDecimal totalCredits) {
        AgentResponseUsage usage = new AgentResponseUsage();
        usage.setId(90001L);
        usage.setOwnerType("WEB");
        usage.setOwnerId(10001L);
        usage.setAssistantMessageId(30002L);
        usage.setResponseId("resp_123");
        usage.setUsageStatus("COMPLETE");
        usage.setBillingStatus("PENDING");
        usage.setTotalCredits(totalCredits);
        return usage;
    }

    private UserCredit userCredit(String balance, String totalSpent) {
        UserCredit userCredit = new UserCredit();
        userCredit.setId(80001L);
        userCredit.setUserId(10001L);
        userCredit.setBalance(new BigDecimal(balance));
        userCredit.setTotalEarned(new BigDecimal("20.00"));
        userCredit.setTotalSpent(new BigDecimal(totalSpent));
        userCredit.setIsDeleted(0);
        return userCredit;
    }
}
