package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.dto.WebLoginDTO;
import com.docpilot.web.model.dto.WebRefreshTokenDTO;
import com.docpilot.web.model.dto.WebRegisterDTO;
import com.docpilot.web.model.vo.WebCaptchaVO;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.service.WebAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/auth")
@RequiredArgsConstructor
@Tag(name = "web-auth-public", description = "前台公开认证接口")
public class WebAuthPublicController {

    private final WebAuthService webAuthService;

    @GetMapping("/captcha")
    @Operation(operationId = "getWebCaptcha", summary = "获取前台图形验证码")
    public R<WebCaptchaVO> getCaptcha() {
        return R.ok(webAuthService.generateCaptcha());
    }

    @PostMapping("/register")
    @Operation(operationId = "registerWebUser", summary = "注册前台用户")
    public R<WebLoginVO> register(@Valid @RequestBody WebRegisterDTO registerDTO) {
        return R.ok(webAuthService.register(registerDTO));
    }

    @PostMapping("/login")
    @Operation(operationId = "loginWebUser", summary = "前台用户登录")
    public R<WebLoginVO> login(@Valid @RequestBody WebLoginDTO loginDTO) {
        return R.ok(webAuthService.login(loginDTO));
    }

    @PostMapping("/refresh")
    @Operation(operationId = "refreshWebToken", summary = "刷新前台Token")
    public R<WebLoginVO> refresh(@Valid @RequestBody WebRefreshTokenDTO refreshTokenDTO) {
        return R.ok(webAuthService.refreshToken(refreshTokenDTO));
    }
}
