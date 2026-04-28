package com.docpilot.infra.llm;

import java.net.URI;
import java.net.URISyntaxException;

public class LlmRequestSupport {

    public URI resolveUri(String rawBaseUrl, String path) {
        String normalizedBaseUrl = normalizeBaseUrl(rawBaseUrl);
        try {
            URI baseUri = new URI(normalizedBaseUrl);
            String basePath = baseUri.getPath() == null ? "" : baseUri.getPath().replaceAll("/+$", "");
            String nextPath = basePath + (path.startsWith("/") ? path : "/" + path);
            return new URI(
                baseUri.getScheme(),
                baseUri.getAuthority(),
                nextPath,
                null,
                null
            );
        } catch (URISyntaxException e) {
            throw new LlmClientException("模型 API 地址格式不正确", e);
        }
    }

    public String normalizeBaseUrl(String rawBaseUrl) {
        if (rawBaseUrl == null || rawBaseUrl.isBlank()) {
            throw new LlmClientException("请先填写模型 API 地址");
        }

        try {
            URI uri = new URI(rawBaseUrl.trim());
            String scheme = uri.getScheme();
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                throw new LlmClientException("模型 API 地址仅支持 http 或 https");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new LlmClientException("模型 API 地址缺少主机名");
            }

            String path = uri.getPath() == null ? "" : uri.getPath().replaceAll("/+$", "");
            if (path.equalsIgnoreCase("/v1")) {
                path = "";
            } else if (path.toLowerCase().endsWith("/v1")) {
                path = path.substring(0, path.length() - 3);
            }

            return new URI(uri.getScheme(), uri.getAuthority(), path, null, null).toString();
        } catch (URISyntaxException e) {
            throw new LlmClientException("模型 API 地址格式不正确", e);
        }
    }

    public String normalizeAuthorization(String rawApiKey) {
        if (rawApiKey == null || rawApiKey.isBlank()) {
            return null;
        }
        String trimmed = rawApiKey.trim();
        if (trimmed.regionMatches(true, 0, "bearer ", 0, 7)) {
            String token = trimmed.substring(7).trim();
            return token.isEmpty() ? null : "Bearer " + token;
        }
        return "Bearer " + trimmed;
    }
}
