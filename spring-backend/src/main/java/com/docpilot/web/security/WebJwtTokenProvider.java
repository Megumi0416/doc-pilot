package com.docpilot.web.security;

import cn.hutool.core.util.StrUtil;
import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.docpilot.common.redis.RedisKeys;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebJwtTokenProvider {

    private static final String USER_ID_KEY = "userId";
    private static final String USERNAME_KEY = "username";
    private static final String TOKEN_TYPE_KEY = "tokenType";
    private static final String ACCESS_TOKEN_TYPE = "access";
    private static final String REFRESH_TOKEN_TYPE = "refresh";

    @Value("${web-jwt.secret}")
    private String secret;

    @Value("${web-jwt.access-expiration}")
    private long accessExpiration;

    @Value("${web-jwt.refresh-expiration}")
    private long refreshExpiration;

    private final RedisTemplate<String, Object> redisTemplate;

    private Algorithm algorithm;

    @PostConstruct
    public void init() {
        algorithm = Algorithm.HMAC256(secret);
    }

    public String generateAccessToken(Long userId, String username) {
        return generateToken(userId, username, ACCESS_TOKEN_TYPE, accessExpiration);
    }

    public String generateRefreshToken(Long userId, String username) {
        return generateToken(userId, username, REFRESH_TOKEN_TYPE, refreshExpiration);
    }

    private String generateToken(Long userId, String username, String tokenType, long expiration) {
        Date now = new Date();
        Date expiresAt = new Date(now.getTime() + expiration);
        return JWT.create()
            .withClaim(USER_ID_KEY, userId)
            .withClaim(USERNAME_KEY, username)
            .withClaim(TOKEN_TYPE_KEY, tokenType)
            .withIssuedAt(now)
            .withExpiresAt(expiresAt)
            .sign(algorithm);
    }

    public DecodedJWT verifyToken(String token) {
        try {
            JWTVerifier verifier = JWT.require(algorithm).build();
            return verifier.verify(token);
        } catch (JWTVerificationException e) {
            log.warn("Web Token验证失败: {}", e.getMessage());
            return null;
        }
    }

    public Long getUserIdFromJwt(DecodedJWT jwt) {
        return jwt.getClaim(USER_ID_KEY).asLong();
    }

    public Long getUserIdFromToken(String token) {
        DecodedJWT jwt = verifyToken(token);
        return jwt != null ? getUserIdFromJwt(jwt) : null;
    }

    public boolean isAccessToken(DecodedJWT jwt) {
        return ACCESS_TOKEN_TYPE.equals(jwt.getClaim(TOKEN_TYPE_KEY).asString());
    }

    public boolean isRefreshToken(DecodedJWT jwt) {
        return REFRESH_TOKEN_TYPE.equals(jwt.getClaim(TOKEN_TYPE_KEY).asString());
    }

    public void addToBlacklist(String token) {
        if (StrUtil.isBlank(token)) {
            return;
        }
        DecodedJWT jwt = verifyToken(token);
        if (jwt == null) {
            return;
        }
        long remainingTime = jwt.getExpiresAt().getTime() - System.currentTimeMillis();
        if (remainingTime > 0) {
            redisTemplate.opsForValue().set(
                RedisKeys.WEB_TOKEN_BLACKLIST.key(token),
                "1",
                remainingTime,
                TimeUnit.MILLISECONDS
            );
        }
    }

    public boolean isInBlacklist(String token) {
        if (StrUtil.isBlank(token)) {
            return false;
        }
        return Boolean.TRUE.equals(redisTemplate.hasKey(RedisKeys.WEB_TOKEN_BLACKLIST.key(token)));
    }

    public long getAccessTokenExpiration() {
        return accessExpiration / 1000;
    }

    public long getRefreshTokenExpirationMillis() {
        return refreshExpiration;
    }
}
