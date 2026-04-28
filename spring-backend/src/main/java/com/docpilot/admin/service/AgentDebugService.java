package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.agent.AgentChatStreamDTO;
import com.docpilot.admin.model.dto.agent.AgentConnectionDTO;
import com.docpilot.admin.model.dto.agent.AgentCreateConversationDTO;
import com.docpilot.admin.model.dto.agent.AgentDeleteConversationDTO;
import com.docpilot.admin.model.vo.agent.AgentConnectionCheckVO;
import com.docpilot.admin.model.vo.agent.AgentConversationDetailVO;
import com.docpilot.admin.model.vo.agent.AgentConversationSummaryVO;
import com.docpilot.admin.model.vo.agent.AgentModelVO;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.List;

public interface AgentDebugService {

    List<AgentConversationSummaryVO> listConversations(String keyword);

    AgentConversationDetailVO getConversationDetail(Long id);

    AgentConversationSummaryVO createConversation(AgentCreateConversationDTO dto);

    void deleteConversation(AgentDeleteConversationDTO dto);

    AgentConnectionCheckVO checkConnection(AgentConnectionDTO dto);

    List<AgentModelVO> listModels(AgentConnectionDTO dto);

    StreamingResponseBody streamChat(AgentChatStreamDTO dto);
}
