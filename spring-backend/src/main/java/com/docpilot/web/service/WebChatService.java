package com.docpilot.web.service;

import com.docpilot.web.model.vo.chat.WebConversationDetailVO;
import com.docpilot.web.model.vo.chat.WebConversationSummaryVO;
import com.docpilot.web.model.vo.chat.WebMessageVO;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.List;

public interface WebChatService {

    List<WebConversationSummaryVO> listConversations();

    WebConversationSummaryVO createConversation(String title);

    WebConversationDetailVO getConversationDetail(String conversationId);

    void deleteConversation(String conversationId);

    StreamingResponseBody streamChat(String conversationId, String message);
}
