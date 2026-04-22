package com.docpilot.web.security;

import cn.hutool.core.util.StrUtil;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Map;

@Slf4j
@Component
public class SupabaseJwtVerifier {

    @Value("${supabase.jwt-secret}")
    private String supabaseJwtSecret;

    private Algorithm algorithm;

    @PostConstruct
    public void init() {
        algorithm = Algorithm.HMAC256(supabaseJwtSecret);
    }

    /**
     * 验证 Supabase JWT 并提取用户信息
     * @param token Supabase access_token
     * @return 验证成功返回 SupabaseUser，失败返回 null
     */
    public SupabaseUser verify(String token) {
        DecodedJWT jwt = verifyToken(token);
        if (jwt == null) {
            return null;
        }

        Map<String, Object> userMetadata = getClaimMap(jwt, "user_metadata");
        Map<String, Object> appMetadata = getClaimMap(jwt, "app_metadata");

        String sub = jwt.getSubject();
        String email = jwt.getClaim("email").asString();
        String provider = extractProvider(appMetadata);
        String providerUid = extractProviderUid(userMetadata, sub);
        String nickname = extractNickname(userMetadata, email, providerUid);
        String avatarUrl = extractAvatarUrl(userMetadata);

        if (StrUtil.hasBlank(sub, provider, providerUid)) {
            log.warn("Supabase Token缺少必要用户信息: sub={}, provider={}, providerUid={}", sub, provider, providerUid);
            return null;
        }

        return new SupabaseUser(sub, provider, providerUid, email, nickname, avatarUrl, userMetadata);
    }

    private DecodedJWT verifyToken(String token) {
        if (StrUtil.isBlank(token)) {
            return null;
        }
        try {
            return JWT.require(algorithm).build().verify(token);
        } catch (JWTVerificationException e) {
            log.warn("Supabase Token验证失败: {}", e.getMessage());
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> getClaimMap(DecodedJWT jwt, String claimName) {
        Map<String, Object> claimMap = jwt.getClaim(claimName).asMap();
        return claimMap != null ? claimMap : Collections.emptyMap();
    }

    private String extractProvider(Map<String, Object> appMetadata) {
        Object provider = appMetadata.get("provider");
        return provider instanceof String value ? value : null;
    }

    private String extractProviderUid(Map<String, Object> userMetadata, String sub) {
        String[] candidateKeys = {"user_name", "preferred_username", "name", "login"};
        for (String key : candidateKeys) {
            Object value = userMetadata.get(key);
            if (value instanceof String text && StrUtil.isNotBlank(text)) {
                return text;
            }
        }
        return sub;
    }

    private String extractNickname(Map<String, Object> userMetadata, String email, String providerUid) {
        String[] candidateKeys = {"full_name", "user_name", "preferred_username", "name"};
        for (String key : candidateKeys) {
            Object value = userMetadata.get(key);
            if (value instanceof String text && StrUtil.isNotBlank(text)) {
                return text;
            }
        }
        if (StrUtil.isNotBlank(email) && email.contains("@")) {
            return StrUtil.subBefore(email, "@", false);
        }
        return providerUid;
    }

    private String extractAvatarUrl(Map<String, Object> userMetadata) {
        Object avatarUrl = userMetadata.get("avatar_url");
        return avatarUrl instanceof String value ? value : null;
    }
}
