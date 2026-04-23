package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Schema(description = "前台用户第三方绑定VO")
@Data
public class FrontUserOAuthBindingVO {

    @Schema(description = "绑定ID")
    private Long id;

    @Schema(description = "用户ID")
    private Long userId;

    @Schema(description = "OAuth提供商")
    private String provider;

    @Schema(description = "第三方平台用户唯一标识")
    private String providerUid;

    @Schema(description = "OAuth返回邮箱")
    private String email;

    @Schema(description = "OAuth返回昵称")
    private String nickname;

    @Schema(description = "OAuth返回头像")
    private String avatarUrl;

    @Schema(description = "绑定时间")
    private LocalDateTime createTime;

    @Schema(description = "更新时间")
    private LocalDateTime updateTime;
}
