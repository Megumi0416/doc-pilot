package com.docpilot.web.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "OAuth 登录请求")
public class OAuthLoginDTO {

    @Schema(description = "OAuth 提供商", example = "github")
    @NotBlank(message = "OAuth提供商不能为空")
    private String provider;

    @Schema(description = "Supabase 签发的 access_token")
    @NotBlank(message = "Supabase access token不能为空")
    private String supabaseAccessToken;
}
