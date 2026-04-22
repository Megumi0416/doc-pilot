package com.docpilot.web.security;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupabaseUser {

    @Schema(description = "Supabase 用户唯一标识，对应 JWT 的 sub")
    private String sub;

    @Schema(description = "OAuth 提供商，例如 github / google")
    private String provider;

    @Schema(description = "第三方平台用户唯一标识")
    private String providerUid;

    @Schema(description = "用户邮箱")
    private String email;

    @Schema(description = "昵称")
    private String nickname;

    @Schema(description = "头像")
    private String avatarUrl;

    @Schema(description = "原始 user_metadata")
    private Map<String, Object> userMetadata;
}
