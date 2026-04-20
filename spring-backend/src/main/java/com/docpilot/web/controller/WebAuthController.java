package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.vo.WebUserVO;
import com.docpilot.web.service.WebAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "web-auth", description = "前台受保护认证接口")
public class WebAuthController {

    private final WebAuthService webAuthService;

    @PostMapping("/logout")
    @Operation(operationId = "logoutWebUser", summary = "前台用户登出")
    public R<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        webAuthService.logout(authorization);
        return R.ok();
    }

    @GetMapping("/me")
    @Operation(operationId = "getCurrentWebUser", summary = "获取当前前台用户信息")
    public R<WebUserVO> getCurrentUser() {
        return R.ok(webAuthService.getCurrentUser());
    }
}
