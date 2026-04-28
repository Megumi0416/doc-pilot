package com.docpilot.infra.agent;

import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

@Component
public class AgentApiKeyCipher {

    private static final String VERSION = "v1";
    private static final int IV_LENGTH = 12;
    private static final int TAG_LENGTH_BIT = 128;

    private final SecretKeySpec secretKeySpec;
    private final SecureRandom secureRandom = new SecureRandom();

    public AgentApiKeyCipher(@Value("${agent.api-key-secret}") String secret) {
        this.secretKeySpec = new SecretKeySpec(sha256(secret), "AES");
    }

    public String encrypt(String apiKey) {
        String normalizedApiKey = requireApiKey(apiKey);
        byte[] iv = new byte[IV_LENGTH];
        secureRandom.nextBytes(iv);

        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, secretKeySpec, new GCMParameterSpec(TAG_LENGTH_BIT, iv));
            byte[] encrypted = cipher.doFinal(normalizedApiKey.getBytes(StandardCharsets.UTF_8));
            return VERSION
                + ":"
                + Base64.getEncoder().encodeToString(iv)
                + ":"
                + Base64.getEncoder().encodeToString(encrypted);
        } catch (GeneralSecurityException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Agent API Key 加密失败");
        }
    }

    public String decrypt(String cipherText) {
        if (cipherText == null || cipherText.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "Agent API Key 不存在");
        }

        String[] parts = cipherText.split(":", 3);
        if (parts.length != 3 || !VERSION.equals(parts[0])) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Agent API Key 数据格式不正确");
        }

        try {
            byte[] iv = Base64.getDecoder().decode(parts[1]);
            byte[] encrypted = Base64.getDecoder().decode(parts[2]);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, secretKeySpec, new GCMParameterSpec(TAG_LENGTH_BIT, iv));
            byte[] decrypted = cipher.doFinal(encrypted);
            return new String(decrypted, StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Agent API Key 解密失败，请重新录入");
        }
    }

    public String mask(String apiKey) {
        String normalizedApiKey = requireApiKey(apiKey);
        String prefix = "";
        String token = normalizedApiKey;
        if (normalizedApiKey.regionMatches(true, 0, "bearer ", 0, 7)) {
            prefix = "Bearer ";
            token = normalizedApiKey.substring(7).trim();
        }

        if (token.length() <= 4) {
            return prefix + "***";
        }
        int visiblePrefixLength = token.length() <= 8 ? 2 : 3;
        int visibleSuffixLength = token.length() <= 8 ? 2 : 4;
        return prefix
            + token.substring(0, visiblePrefixLength)
            + "***"
            + token.substring(token.length() - visibleSuffixLength);
    }

    private String requireApiKey(String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "API Key 不能为空");
        }
        return apiKey.trim();
    }

    private byte[] sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return digest.digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "Agent API Key 密钥初始化失败");
        }
    }
}
