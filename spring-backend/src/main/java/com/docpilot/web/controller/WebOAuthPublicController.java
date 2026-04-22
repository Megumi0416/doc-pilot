package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.dto.OAuthLoginDTO;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.service.WebOAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/auth/oauth")
@RequiredArgsConstructor
@Tag(name = "web-oauth-public", description = "前台 OAuth 登录公开接口")
public class WebOAuthPublicController {

    private final WebOAuthService webOAuthService;

    @PostMapping("/login")
    @Operation(operationId = "oauthLogin", summary = "OAuth 登录/注册")
    public R<WebLoginVO> oauthLogin(@Valid @RequestBody OAuthLoginDTO loginDTO) {
        return R.ok(webOAuthService.oauthLogin(loginDTO));
    }
}
