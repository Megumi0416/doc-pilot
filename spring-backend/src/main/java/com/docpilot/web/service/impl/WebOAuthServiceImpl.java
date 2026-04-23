package com.docpilot.web.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.common.redis.RedisKeys;
import com.docpilot.domain.user.mapper.UserAccountMapper;
import com.docpilot.domain.user.mapper.UserOAuthProviderMapper;
import com.docpilot.web.model.dto.OAuthLoginDTO;
import com.docpilot.domain.user.model.entity.UserAccount;
import com.docpilot.domain.user.model.entity.UserOAuthProvider;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.model.vo.WebUserVO;
import com.docpilot.web.security.SupabaseJwtVerifier;
import com.docpilot.web.security.SupabaseUser;
import com.docpilot.web.security.WebJwtTokenProvider;
import com.docpilot.web.service.WebOAuthService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class WebOAuthServiceImpl implements WebOAuthService {

    private final SupabaseJwtVerifier supabaseJwtVerifier;
    private final UserOAuthProviderMapper userOAuthProviderMapper;
    private final UserAccountMapper userAccountMapper;
    private final WebJwtTokenProvider webJwtTokenProvider;
    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public WebLoginVO oauthLogin(OAuthLoginDTO loginDTO) {
        SupabaseUser supabaseUser = supabaseJwtVerifier.verify(loginDTO.getSupabaseAccessToken());
        UserAccount userAccount = null;
        if (supabaseUser == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "OAuth认证失败");
        }
        if (!StrUtil.equals(loginDTO.getProvider(), supabaseUser.getProvider())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "OAuth提供商不匹配");
        }

        UserOAuthProvider binding = userOAuthProviderMapper.selectOne(
            new LambdaQueryWrapper<UserOAuthProvider>()
                .eq(UserOAuthProvider::getProvider, supabaseUser.getProvider())
                .eq(UserOAuthProvider::getProviderUid, supabaseUser.getProviderUid())
                .eq(UserOAuthProvider::getIsDeleted, 0)
        );

        if (binding != null) {
            userAccount = userAccountMapper.selectById(binding.getUserId());
            if (userAccount == null || Integer.valueOf(1).equals(userAccount.getIsDeleted())) {
                throw new BusinessException(ResultCode.NOT_FOUND, "用户账号不存在");
            }
            if (!Integer.valueOf(1).equals(userAccount.getStatus())) {
                throw new BusinessException(ResultCode.ACCOUNT_LOCKED, "账户已被禁用");
            }
            updateOAuthBinding(binding, supabaseUser);
        } else if (StrUtil.isNotBlank(supabaseUser.getEmail())) {
            userAccount = userAccountMapper.selectOne(
                new LambdaQueryWrapper<UserAccount>()
                    .eq(UserAccount::getEmail, supabaseUser.getEmail())
                    .eq(UserAccount::getIsDeleted, 0)
            );
            if (userAccount != null && !Integer.valueOf(1).equals(userAccount.getStatus())) {
                throw new BusinessException(ResultCode.ACCOUNT_LOCKED, "账户已被禁用");
            }
        }

        if (userAccount == null) {
            userAccount = new UserAccount();
            userAccount.setUsername(resolveInitialUsername(supabaseUser));
            userAccount.setPassword(null);
            userAccount.setNickname(StrUtil.blankToDefault(supabaseUser.getNickname(), supabaseUser.getProviderUid()));
            userAccount.setEmail(supabaseUser.getEmail());
            userAccount.setAvatar(supabaseUser.getAvatarUrl());
            userAccount.setStatus(1);
            userAccountMapper.insert(userAccount);
        }

        if (binding == null) {
            binding = new UserOAuthProvider();
            binding.setUserId(userAccount.getId());
            binding.setProvider(supabaseUser.getProvider());
            binding.setProviderUid(supabaseUser.getProviderUid());
            binding.setEmail(supabaseUser.getEmail());
            binding.setNickname(supabaseUser.getNickname());
            binding.setAvatarUrl(supabaseUser.getAvatarUrl());
            binding.setRawUserMeta(serializeUserMetadata(supabaseUser));
            LocalDateTime now = LocalDateTime.now();
            binding.setCreateTime(now);
            binding.setUpdateTime(now);
            binding.setIsDeleted(0);
            userOAuthProviderMapper.insertOAuthProvider(binding);
        }

        return issueLoginTokens(userAccount);
    }

    private String resolveInitialUsername(SupabaseUser supabaseUser) {
        String baseUsername = StrUtil.blankToDefault(supabaseUser.getProviderUid(), "oauth_user");
        String candidate = baseUsername;
        int suffix = 1;

        while (userAccountMapper.selectCount(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getUsername, candidate)
                .eq(UserAccount::getIsDeleted, 0)
        ) > 0) {
            candidate = baseUsername + "_" + suffix++;
        }

        return candidate;
    }

    private void updateOAuthBinding(UserOAuthProvider binding, SupabaseUser supabaseUser) {
        binding.setEmail(supabaseUser.getEmail());
        binding.setNickname(supabaseUser.getNickname());
        binding.setAvatarUrl(supabaseUser.getAvatarUrl());
        binding.setRawUserMeta(serializeUserMetadata(supabaseUser));
        binding.setUpdateTime(LocalDateTime.now());
        userOAuthProviderMapper.updateOAuthBinding(binding);
    }

    private String serializeUserMetadata(SupabaseUser supabaseUser) {
        if (supabaseUser.getUserMetadata() == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(supabaseUser.getUserMetadata());
        } catch (JsonProcessingException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "OAuth用户元数据序列化失败");
        }
    }

    private WebLoginVO issueLoginTokens(UserAccount userAccount) {
        String accessToken = webJwtTokenProvider.generateAccessToken(userAccount.getId(), userAccount.getUsername());
        String refreshToken = webJwtTokenProvider.generateRefreshToken(userAccount.getId(), userAccount.getUsername());

        redisTemplate.opsForValue().set(
            RedisKeys.WEB_USER_REFRESH_TOKEN.key(userAccount.getId().toString()),
            refreshToken,
            webJwtTokenProvider.getRefreshTokenExpirationMillis(),
            TimeUnit.MILLISECONDS
        );

        WebLoginVO loginVO = new WebLoginVO();
        loginVO.setAccessToken(accessToken);
        loginVO.setRefreshToken(refreshToken);
        loginVO.setTokenType("Bearer");
        loginVO.setExpiresIn(webJwtTokenProvider.getAccessTokenExpiration());
        loginVO.setUser(buildUserVO(userAccount));
        return loginVO;
    }

    private WebUserVO buildUserVO(UserAccount userAccount) {
        WebUserVO userVO = new WebUserVO();
        BeanUtils.copyProperties(userAccount, userVO);
        return userVO;
    }
}
