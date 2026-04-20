package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "前台登录响应")
public class WebLoginVO {

    @Schema(description = "Access Token", example = "eyJhbGciOiJIUzI1NiJ9...")
    private String accessToken;

    @Schema(description = "Refresh Token", example = "eyJhbGciOiJIUzI1NiJ9...")
    private String refreshToken;

    @Schema(description = "Token类型", example = "Bearer")
    private String tokenType;

    @Schema(description = "Access Token剩余有效期（秒）", example = "1800")
    private Long expiresIn;

    @Schema(description = "当前用户信息")
    private WebUserVO user;
}
