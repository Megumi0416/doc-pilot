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

    public DecodedJWT verifyToken(String token) {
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
}
