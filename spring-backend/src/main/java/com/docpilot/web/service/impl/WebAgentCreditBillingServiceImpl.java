package com.docpilot.web.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.domain.agent.mapper.AgentResponseUsageMapper;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import com.docpilot.domain.credit.mapper.CreditTransactionMapper;
import com.docpilot.domain.credit.mapper.UserCreditMapper;
import com.docpilot.domain.credit.model.entity.CreditTransaction;
import com.docpilot.domain.credit.model.entity.UserCredit;
import com.docpilot.web.service.WebAgentCreditBillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WebAgentCreditBillingServiceImpl implements WebAgentCreditBillingService {

    private static final String OWNER_TYPE_WEB = "WEB";
    private static final String USAGE_STATUS_COMPLETE = "COMPLETE";
    private static final String TX_TYPE_CONSUME = "consume";
    private static final String TX_SOURCE_AGENT = "agent";
    private static final String BILLING_STATUS_BILLED = "BILLED";
    private static final String BILLING_STATUS_FAILED = "FAILED";
    private static final String BILLING_STATUS_IGNORED = "IGNORED";
    private static final String DESCRIPTION_AGENT_CONSUME = "Agent对话消费";

    private final UserCreditMapper userCreditMapper;
    private final CreditTransactionMapper creditTransactionMapper;
    private final AgentResponseUsageMapper agentResponseUsageMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void billCompleteUsage(AgentResponseUsage usage) {
        if (!isBillableWebCompleteUsage(usage)) {
            return;
        }

        BigDecimal amount = normalizePositiveCredits(usage.getTotalCredits());
        if (amount.signum() <= 0) {
            markUsageBillingStatus(usage, BILLING_STATUS_IGNORED, true);
            return;
        }

        String referenceId = resolveReferenceId(usage);
        List<String> idempotencyReferenceIds = resolveIdempotencyReferenceIds(usage);
        if (hasExistingAgentConsumeTransaction(idempotencyReferenceIds)) {
            markUsageBillingStatus(usage, BILLING_STATUS_BILLED, false);
            return;
        }

        UserCredit userCredit = userCreditMapper.selectByUserIdForUpdate(usage.getOwnerId());
        if (hasExistingAgentConsumeTransaction(idempotencyReferenceIds)) {
            markUsageBillingStatus(usage, BILLING_STATUS_BILLED, false);
            return;
        }
        if (userCredit == null || defaultDecimal(userCredit.getBalance()).compareTo(amount) < 0) {
            markUsageBillingStatus(usage, BILLING_STATUS_FAILED, false);
            return;
        }

        BigDecimal beforeBalance = defaultDecimal(userCredit.getBalance());
        BigDecimal afterBalance = beforeBalance.subtract(amount);
        userCredit.setBalance(afterBalance);
        userCredit.setTotalSpent(defaultDecimal(userCredit.getTotalSpent()).add(amount));
        userCreditMapper.updateById(userCredit);

        CreditTransaction transaction = new CreditTransaction();
        transaction.setUserId(usage.getOwnerId());
        transaction.setType(TX_TYPE_CONSUME);
        transaction.setAmount(amount.negate());
        transaction.setBalanceBefore(beforeBalance);
        transaction.setBalanceAfter(afterBalance);
        transaction.setSource(TX_SOURCE_AGENT);
        transaction.setReferenceId(referenceId);
        transaction.setDescription(DESCRIPTION_AGENT_CONSUME);
        creditTransactionMapper.insert(transaction);

        markUsageBillingStatus(usage, BILLING_STATUS_BILLED, true);
    }

    static BigDecimal normalizePositiveCredits(BigDecimal totalCredits) {
        if (totalCredits == null || totalCredits.signum() <= 0) {
            return BigDecimal.ZERO;
        }
        return totalCredits;
    }

    static String resolveReferenceId(AgentResponseUsage usage) {
        String responseId = normalize(usage.getResponseId());
        if (responseId != null) {
            return responseId;
        }
        if (usage.getAssistantMessageId() != null) {
            return String.valueOf(usage.getAssistantMessageId());
        }
        return String.valueOf(usage.getId());
    }

    static List<String> resolveIdempotencyReferenceIds(AgentResponseUsage usage) {
        List<String> referenceIds = new ArrayList<>();
        addReferenceId(referenceIds, normalize(usage.getResponseId()));
        if (usage.getAssistantMessageId() != null) {
            addReferenceId(referenceIds, String.valueOf(usage.getAssistantMessageId()));
        }
        if (usage.getId() != null) {
            addReferenceId(referenceIds, String.valueOf(usage.getId()));
        }
        return referenceIds;
    }

    private boolean isBillableWebCompleteUsage(AgentResponseUsage usage) {
        return usage != null
            && usage.getOwnerId() != null
            && OWNER_TYPE_WEB.equals(usage.getOwnerType())
            && USAGE_STATUS_COMPLETE.equals(usage.getUsageStatus());
    }

    private boolean hasExistingAgentConsumeTransaction(List<String> referenceIds) {
        if (referenceIds.isEmpty()) {
            return false;
        }
        Long count = creditTransactionMapper.selectCount(
            new LambdaQueryWrapper<CreditTransaction>()
                .eq(CreditTransaction::getType, TX_TYPE_CONSUME)
                .eq(CreditTransaction::getSource, TX_SOURCE_AGENT)
                .in(CreditTransaction::getReferenceId, referenceIds)
                .eq(CreditTransaction::getIsDeleted, 0)
        );
        return count != null && count > 0;
    }

    private void markUsageBillingStatus(AgentResponseUsage usage, String billingStatus, boolean billed) {
        if (usage.getId() == null) {
            return;
        }
        AgentResponseUsage update = new AgentResponseUsage();
        update.setId(usage.getId());
        update.setBillingStatus(billingStatus);
        if (billed) {
            update.setBilledAt(LocalDateTime.now());
        }
        agentResponseUsageMapper.updateById(update);
        usage.setBillingStatus(billingStatus);
        if (billed) {
            usage.setBilledAt(update.getBilledAt());
        }
    }

    private static BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static void addReferenceId(List<String> referenceIds, String referenceId) {
        if (referenceId != null && !referenceIds.contains(referenceId)) {
            referenceIds.add(referenceId);
        }
    }
}
