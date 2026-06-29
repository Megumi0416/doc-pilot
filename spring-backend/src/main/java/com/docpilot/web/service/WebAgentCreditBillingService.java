package com.docpilot.web.service;

import com.docpilot.domain.agent.model.entity.AgentResponseUsage;

public interface WebAgentCreditBillingService {

    void billCompleteUsage(AgentResponseUsage usage);
}
