package com.docpilot.web.service.impl;

import com.docpilot.domain.agent.model.entity.AgentConversation;
import com.docpilot.domain.agent.model.entity.AgentFile;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentMessage;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import com.docpilot.infra.agent.HermesResponseStreamRequest;
import com.docpilot.infra.agent.HermesTokenUsage;
import com.docpilot.web.model.vo.chat.WebConversationDetailVO;
import com.docpilot.web.model.vo.chat.WebConversationSummaryVO;
import com.docpilot.web.model.vo.chat.WebCreditUsageVO;
import com.docpilot.web.model.vo.chat.WebMessageVO;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class WebChatServiceImplTest {

    @Test
    void streamRequestUsesCurrentRuntimeInstructionsInsteadOfStoredSnapshot() {
        AgentConversation conversation = new AgentConversation();
        conversation.setSystemPromptSnapshot("snapshot without current uploads");

        AgentInstance agentInstance = new AgentInstance();
        agentInstance.setBaseUrl("http://hermes.local");

        HermesResponseStreamRequest request = WebChatServiceImpl.buildStreamRequest(
            agentInstance,
            "secret",
            "gpt-5-mini",
            "user input",
            "runtime instructions with latest uploaded files",
            "resp_123",
            Collections.emptyList()
        );

        assertEquals("runtime instructions with latest uploaded files", request.instructions());
    }

    @Test
    void buildsOutputFileRecordFromAssistantFileBlock() {
        WebAgentFileBlockParser.FileBlock block =
            new WebAgentFileBlockParser.FileBlock("outputs/result.xlsx", "result.xlsx");

        AgentFile record = WebChatServiceImpl.buildOutputFileRecord(
            90001L,
            10001L,
            30001L,
            block
        );

        assertEquals(90001L, record.getConversationId());
        assertEquals("WEB", record.getOwnerType());
        assertEquals(10001L, record.getOwnerId());
        assertEquals("OUTPUT", record.getFileRole());
        assertEquals("result.xlsx", record.getOriginalName());
        assertEquals("result.xlsx", record.getStoredName());
        assertEquals("outputs/result.xlsx", record.getRelativePath());
        assertEquals(30001L, record.getSourceMessageId());
    }

    @Test
    void buildUsageRecordCalculatesCreditSnapshotAndConversationTotals() {
        AgentConversation conversation = webConversation();
        conversation.setTotalInputTokens(10L);
        conversation.setTotalOutputTokens(20L);
        conversation.setTotalTokens(30L);
        conversation.setTotalCacheReadTokens(4L);
        conversation.setTotalCacheWriteTokens(5L);
        conversation.setTotalReasoningTokens(6L);

        AgentResponseUsage usage = WebChatServiceImpl.buildUsageRecord(
            conversation,
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            new HermesTokenUsage(100L, 50L, null, 10L, 5L, 7L),
            "completed",
            null,
            "{\"input_tokens\":100}"
        );

        assertEquals("COMPLETE", usage.getUsageStatus());
        assertEquals("PENDING", usage.getBillingStatus());
        assertEquals("WEB", usage.getOwnerType());
        assertEquals(10001L, usage.getOwnerId());
        assertEquals("WEB_WORKSPACE", usage.getScene());
        assertEquals("RESPONSES", usage.getApiMode());
        assertEquals(150L, usage.getTotalTokens());
        assertEquals(110L, usage.getConversationInputTokens());
        assertEquals(70L, usage.getConversationOutputTokens());
        assertEquals(180L, usage.getConversationTotalTokens());
        assertEquals(new BigDecimal("0.10"), usage.getInputRatePer1kTokens());
        assertEquals(new BigDecimal("0.20"), usage.getOutputRatePer1kTokens());
        assertEquals(new BigDecimal("0.010000"), usage.getInputCredits());
        assertEquals(new BigDecimal("0.010000"), usage.getOutputCredits());
        assertEquals(new BigDecimal("0.000300"), usage.getCacheReadCredits());
        assertEquals(new BigDecimal("0.000200"), usage.getCacheWriteCredits());
        assertEquals(new BigDecimal("0.020500"), usage.getTotalCredits());
    }

    @Test
    void buildUsageRecordTreatsMissingOrZeroUsageAsPartialEvenWhenCompleted() {
        AgentResponseUsage noUsage = WebChatServiceImpl.buildUsageRecord(
            webConversation(),
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            null,
            "completed",
            null,
            null
        );

        assertEquals("PARTIAL", noUsage.getUsageStatus());
        assertEquals("IGNORED", noUsage.getBillingStatus());

        AgentResponseUsage zeroUsage = WebChatServiceImpl.buildUsageRecord(
            webConversation(),
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            new HermesTokenUsage(0L, 0L, 0L, 0L, 0L, 0L),
            "completed",
            null,
            "{\"total_tokens\":0}"
        );

        assertEquals("PARTIAL", zeroUsage.getUsageStatus());
        assertEquals("IGNORED", zeroUsage.getBillingStatus());
    }

    @Test
    void buildUsageRecordKeepsCompletedTerminalErrorAsCompleteWhenUsageExists() {
        AgentResponseUsage usage = WebChatServiceImpl.buildUsageRecord(
            webConversation(),
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            new HermesTokenUsage(100L, 50L, null, 0L, 0L, 0L),
            "completed",
            "client disconnected after terminal event",
            "{\"input_tokens\":100}"
        );

        assertEquals("COMPLETE", usage.getUsageStatus());
        assertEquals("PENDING", usage.getBillingStatus());
    }

    @Test
    void mapsCreditUsageFromMessageAndConversationToWebVOs() {
        AgentMessage message = assistantMessage();
        message.setUsageStatus("COMPLETE");
        message.setInputCredits(new BigDecimal("0.010000"));
        message.setOutputCredits(new BigDecimal("0.020000"));
        message.setCacheReadCredits(new BigDecimal("0.003000"));
        message.setCacheWriteCredits(new BigDecimal("0.004000"));
        message.setTotalCredits(new BigDecimal("0.037000"));

        WebMessageVO messageVO = WebChatServiceImpl.toMessageVO(message);

        WebCreditUsageVO turnCreditUsage = messageVO.getTurnCreditUsage();
        assertEquals(new BigDecimal("0.010000"), turnCreditUsage.getInputCredits());
        assertEquals(new BigDecimal("0.020000"), turnCreditUsage.getOutputCredits());
        assertEquals(new BigDecimal("0.003000"), turnCreditUsage.getCacheReadCredits());
        assertEquals(new BigDecimal("0.004000"), turnCreditUsage.getCacheWriteCredits());
        assertEquals(new BigDecimal("0.037000"), turnCreditUsage.getTotalCredits());
        assertEquals("COMPLETE", messageVO.getUsageStatus());
        assertEquals("COMPLETE", messageVO.getCreditUsageStatus());

        AgentConversation conversation = webConversation();
        conversation.setTotalCredits(new BigDecimal("0.123000"));

        WebConversationSummaryVO summaryVO = WebChatServiceImpl.toConversationSummaryVO(conversation);
        WebConversationDetailVO detailVO = WebChatServiceImpl.toConversationDetailVO(conversation, List.of(message));

        assertEquals(new BigDecimal("0.123000"), summaryVO.getTotalCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.123000"), summaryVO.getTotalCredits());
        assertEquals(new BigDecimal("0.123000"), detailVO.getTotalCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.037000"), detailVO.getMessages().get(0).getConversationCreditUsage().getTotalCredits());
    }

    @Test
    void conversationDetailCreditUsageOnlyAccumulatesCompleteMessages() {
        AgentMessage complete = assistantMessage();
        complete.setUsageStatus("COMPLETE");
        complete.setTotalCredits(new BigDecimal("0.010000"));

        AgentMessage partial = assistantMessage();
        partial.setUsageStatus("PARTIAL");
        partial.setTotalCredits(new BigDecimal("0.020000"));

        AgentMessage failed = assistantMessage();
        failed.setUsageStatus("FAILED");
        failed.setTotalCredits(new BigDecimal("0.030000"));

        AgentMessage secondComplete = assistantMessage();
        secondComplete.setUsageStatus("COMPLETE");
        secondComplete.setTotalCredits(new BigDecimal("0.040000"));

        AgentConversation conversation = webConversation();
        conversation.setTotalCredits(new BigDecimal("0.050000"));

        WebConversationDetailVO detailVO = WebChatServiceImpl.toConversationDetailVO(
            conversation,
            List.of(complete, partial, failed, secondComplete)
        );

        List<WebMessageVO> messages = detailVO.getMessages();
        assertEquals(new BigDecimal("0.010000"), messages.get(0).getConversationCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.010000"), messages.get(1).getConversationCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.010000"), messages.get(2).getConversationCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.050000"), messages.get(3).getConversationCreditUsage().getTotalCredits());
        assertEquals(new BigDecimal("0.050000"), detailVO.getTotalCreditUsage().getTotalCredits());
    }

    @Test
    void creditUsageStatusDescribesAccumulationInsteadOfRawUsageStatus() {
        AgentMessage complete = assistantMessage();
        complete.setUsageStatus("COMPLETE");
        complete.setTotalCredits(new BigDecimal("0.010000"));
        assertEquals("COMPLETE", WebChatServiceImpl.toMessageVO(complete).getCreditUsageStatus());

        AgentMessage failedWithCredits = assistantMessage();
        failedWithCredits.setUsageStatus("FAILED");
        failedWithCredits.setTotalCredits(new BigDecimal("0.020000"));
        assertEquals("PARTIAL", WebChatServiceImpl.toMessageVO(failedWithCredits).getCreditUsageStatus());

        AgentMessage partialWithCredits = assistantMessage();
        partialWithCredits.setUsageStatus("PARTIAL");
        partialWithCredits.setTotalCredits(new BigDecimal("0.030000"));
        assertEquals("PARTIAL", WebChatServiceImpl.toMessageVO(partialWithCredits).getCreditUsageStatus());

        AgentMessage partialWithUsageOnly = assistantMessage();
        partialWithUsageOnly.setUsageStatus("PARTIAL");
        partialWithUsageOnly.setTotalTokens(10L);
        assertEquals("PARTIAL", WebChatServiceImpl.toMessageVO(partialWithUsageOnly).getCreditUsageStatus());

        AgentMessage noCredits = assistantMessage();
        noCredits.setUsageStatus("FAILED");
        assertNull(WebChatServiceImpl.toMessageVO(noCredits).getCreditUsageStatus());
    }

    @Test
    void contextUsagePayloadUsesCreditUsageStatusMapping() {
        AgentMessage failedWithCredits = assistantMessage();
        failedWithCredits.setUsageStatus("FAILED");
        failedWithCredits.setTotalCredits(new BigDecimal("0.020000"));

        AgentConversation conversation = webConversation();
        conversation.setTotalCredits(new BigDecimal("0.100000"));

        Map<String, Object> payload = WebChatServiceImpl.buildContextUsagePayload(failedWithCredits, conversation);

        assertEquals("FAILED", payload.get("usageStatus"));
        assertEquals("PARTIAL", payload.get("creditUsageStatus"));
        assertEquals(new BigDecimal("0.100000"),
            ((WebCreditUsageVO) payload.get("conversationCreditUsage")).getTotalCredits());
    }

    @Test
    void buildUsageRecordTreatsIncompleteAndCancelledTerminalUsageAsPartial() {
        AgentResponseUsage incomplete = WebChatServiceImpl.buildUsageRecord(
            webConversation(),
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            new HermesTokenUsage(100L, 50L, null, 0L, 0L, 0L),
            "incomplete",
            "client disconnected after terminal event",
            "{\"input_tokens\":100}"
        );

        assertEquals("PARTIAL", incomplete.getUsageStatus());
        assertEquals("IGNORED", incomplete.getBillingStatus());

        AgentResponseUsage cancelled = WebChatServiceImpl.buildUsageRecord(
            webConversation(),
            30001L,
            assistantMessage(),
            agentInstance(),
            "resp_prev",
            new HermesTokenUsage(100L, 50L, null, 0L, 0L, 0L),
            "cancelled",
            "client disconnected after terminal event",
            "{\"input_tokens\":100}"
        );

        assertEquals("PARTIAL", cancelled.getUsageStatus());
        assertEquals("IGNORED", cancelled.getBillingStatus());
    }

    private AgentConversation webConversation() {
        AgentConversation conversation = new AgentConversation();
        conversation.setId(90001L);
        conversation.setOwnerType("WEB");
        conversation.setOwnerId(10001L);
        conversation.setScene("WEB_WORKSPACE");
        conversation.setTotalInputTokens(0L);
        conversation.setTotalOutputTokens(0L);
        conversation.setTotalTokens(0L);
        conversation.setTotalCacheReadTokens(0L);
        conversation.setTotalCacheWriteTokens(0L);
        conversation.setTotalReasoningTokens(0L);
        return conversation;
    }

    private AgentMessage assistantMessage() {
        AgentMessage assistantMessage = new AgentMessage();
        assistantMessage.setId(30002L);
        assistantMessage.setModel("gpt-5-mini");
        assistantMessage.setModelNameSnapshot("GPT-5 Mini");
        assistantMessage.setResponseId("resp_123");
        assistantMessage.setResponseStatus("completed");
        return assistantMessage;
    }

    private AgentInstance agentInstance() {
        AgentInstance agentInstance = new AgentInstance();
        agentInstance.setId(70001L);
        agentInstance.setName("Web Agent");
        agentInstance.setInputCreditPer1kTokens(new BigDecimal("0.10"));
        agentInstance.setOutputCreditPer1kTokens(new BigDecimal("0.20"));
        agentInstance.setCacheReadCreditPer1kTokens(new BigDecimal("0.03"));
        agentInstance.setCacheWriteCreditPer1kTokens(new BigDecimal("0.04"));
        return agentInstance;
    }
}
