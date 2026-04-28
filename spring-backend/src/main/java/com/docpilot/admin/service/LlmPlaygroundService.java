package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.llm.LlmPlaygroundStreamDTO;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

public interface LlmPlaygroundService {

    StreamingResponseBody streamChat(LlmPlaygroundStreamDTO dto);
}
