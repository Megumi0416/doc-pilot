package com.docpilot.domain.user.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Schema(description = "前台用户OAuth绑定")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("user_oauth_provider")
public class UserOAuthProvider extends BaseEntity {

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

    @Schema(description = "OAuth原始用户元数据")
    private String rawUserMeta;
}
