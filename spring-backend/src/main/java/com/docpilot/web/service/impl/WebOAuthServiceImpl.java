package com.docpilot.web.service.impl;

import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.web.mapper.UserAccountMapper;
import com.docpilot.web.mapper.UserOAuthProviderMapper;
import com.docpilot.web.model.dto.OAuthLoginDTO;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.security.SupabaseJwtVerifier;
import com.docpilot.web.security.SupabaseUser;
import com.docpilot.web.security.WebJwtTokenProvider;
import com.docpilot.web.service.WebOAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class WebOAuthServiceImpl implements WebOAuthService {

    private final SupabaseJwtVerifier supabaseJwtVerifier;
    private final UserOAuthProviderMapper userOAuthProviderMapper;
    private final UserAccountMapper userAccountMapper;
    private final WebJwtTokenProvider webJwtTokenProvider;

    @Override
    @Transactional
    public WebLoginVO oauthLogin(OAuthLoginDTO loginDTO) {
        SupabaseUser supabaseUser = supabaseJwtVerifier.verify(loginDTO.getSupabaseAccessToken());
        if (supabaseUser == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "OAuth认证失败");
        }

        throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "OAuth登录功能尚未完成");
    }
}
