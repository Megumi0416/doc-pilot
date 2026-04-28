package com.docpilot.infra.llm;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class LlmConnectionCheckClient {

    private final LlmModelDiscoveryClient llmModelDiscoveryClient;

    public String checkConnection(String baseUrl, String apiKey, LlmProtocolType protocolType) {
        List<LlmModelOption> models = llmModelDiscoveryClient.discoverModels(baseUrl, apiKey, protocolType);
        if (models.isEmpty()) {
            return "连接成功，但模型列表为空";
        }
        return "连接成功，发现 " + models.size() + " 个模型";
    }
}
