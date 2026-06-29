package com.docpilot.admin.service.impl;

import com.docpilot.admin.model.dto.agent.AgentInstanceCreateDTO;
import com.docpilot.admin.model.dto.agent.AgentInstanceUpdateDTO;
import com.docpilot.domain.agent.mapper.AgentInstanceHealthLogMapper;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.mapper.AgentMessageMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.infra.agent.AgentApiKeyCipher;
import com.docpilot.infra.agent.HermesAgentClient;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AgentInstanceServiceImplTest {

    private AgentInstanceMapper agentInstanceMapper;
    private AgentMessageMapper messageMapper;
    private AgentInstanceServiceImpl service;

    @BeforeEach
    void setUp() {
        agentInstanceMapper = mock(AgentInstanceMapper.class);
        AgentInstanceHealthLogMapper healthLogMapper = mock(AgentInstanceHealthLogMapper.class);
        messageMapper = mock(AgentMessageMapper.class);
        HermesAgentClient hermesAgentClient = mock(HermesAgentClient.class);
        AgentApiKeyCipher apiKeyCipher = mock(AgentApiKeyCipher.class);

        when(hermesAgentClient.normalizeBaseUrl("http://hermes.local")).thenReturn("http://hermes.local");
        when(apiKeyCipher.encrypt("sk-test")).thenReturn("encrypted-key");
        when(apiKeyCipher.mask("sk-test")).thenReturn("sk-***");
        when(agentInstanceMapper.insert(any(AgentInstance.class))).thenAnswer(invocation -> {
            AgentInstance instance = invocation.getArgument(0);
            instance.setId(10L);
            return 1;
        });
        when(agentInstanceMapper.selectById(10L)).thenAnswer(invocation -> {
            AgentInstance instance = new AgentInstance();
            instance.setId(10L);
            return instance;
        });
        when(messageMapper.selectMaps(any())).thenReturn(Collections.emptyList());

        service = new AgentInstanceServiceImpl(
            agentInstanceMapper,
            healthLogMapper,
            messageMapper,
            hermesAgentClient,
            apiKeyCipher,
            new ObjectMapper()
        );
    }

    @Test
    void createInstancePersistsCreditRates() {
        AgentInstanceCreateDTO dto = new AgentInstanceCreateDTO();
        dto.setName("文档助手");
        dto.setCode("doc-agent");
        dto.setBaseUrl("http://hermes.local");
        dto.setApiKey("sk-test");
        dto.setInputCreditPer1kTokens(new BigDecimal("1.250000"));
        dto.setOutputCreditPer1kTokens(new BigDecimal("2.500000"));
        dto.setCacheReadCreditPer1kTokens(new BigDecimal("0.125000"));
        dto.setCacheWriteCreditPer1kTokens(new BigDecimal("0.250000"));

        service.createInstance(dto);

        org.mockito.ArgumentCaptor<AgentInstance> captor = org.mockito.ArgumentCaptor.forClass(AgentInstance.class);
        org.mockito.Mockito.verify(agentInstanceMapper).insert(captor.capture());
        AgentInstance saved = captor.getValue();
        assertEquals(new BigDecimal("1.250000"), saved.getInputCreditPer1kTokens());
        assertEquals(new BigDecimal("2.500000"), saved.getOutputCreditPer1kTokens());
        assertEquals(new BigDecimal("0.125000"), saved.getCacheReadCreditPer1kTokens());
        assertEquals(new BigDecimal("0.250000"), saved.getCacheWriteCreditPer1kTokens());
    }

    @Test
    void updateInstancePersistsCreditRates() {
        AgentInstance existing = new AgentInstance();
        existing.setId(10L);
        existing.setName("旧助手");
        existing.setCode("doc-agent");
        existing.setBaseUrl("http://hermes.local");
        existing.setApiKeyCipher("encrypted-key");
        existing.setApiKeyMask("sk-***");

        when(agentInstanceMapper.selectById(10L)).thenReturn(existing);

        AgentInstanceUpdateDTO dto = new AgentInstanceUpdateDTO();
        dto.setId(10L);
        dto.setName("文档助手");
        dto.setCode("doc-agent");
        dto.setBaseUrl("http://hermes.local");
        dto.setInputCreditPer1kTokens(new BigDecimal("3.750000"));
        dto.setOutputCreditPer1kTokens(new BigDecimal("4.500000"));
        dto.setCacheReadCreditPer1kTokens(new BigDecimal("0.375000"));
        dto.setCacheWriteCreditPer1kTokens(new BigDecimal("0.750000"));

        service.updateInstance(dto);

        org.mockito.ArgumentCaptor<AgentInstance> captor = org.mockito.ArgumentCaptor.forClass(AgentInstance.class);
        org.mockito.Mockito.verify(agentInstanceMapper).updateById(captor.capture());
        AgentInstance saved = captor.getValue();
        assertEquals(new BigDecimal("3.750000"), saved.getInputCreditPer1kTokens());
        assertEquals(new BigDecimal("4.500000"), saved.getOutputCreditPer1kTokens());
        assertEquals(new BigDecimal("0.375000"), saved.getCacheReadCreditPer1kTokens());
        assertEquals(new BigDecimal("0.750000"), saved.getCacheWriteCreditPer1kTokens());
    }
}
