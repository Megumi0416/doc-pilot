package com.docpilot.web.controller;

import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "web-public", description = "Web 端公共接口")
public class WebPublicController {

    @GetMapping("/health")
    @Operation(operationId = "webHealth", summary = "Web健康检查", description = "用于确认 Web API 链路已初始化")
    public R<String> health() {
        return R.ok("web ok");
    }
}
