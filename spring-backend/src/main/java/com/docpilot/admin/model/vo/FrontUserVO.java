package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "前台用户VO")
@Data
public class FrontUserVO {

    @Schema(description = "用户ID")
    private Long id;

    @Schema(description = "用户名")
    private String username;

    @Schema(description = "昵称")
    private String nickname;

    @Schema(description = "邮箱")
    private String email;

    @Schema(description = "手机号")
    private String phone;

    @Schema(description = "头像")
    private String avatar;

    @Schema(description = "状态（1-正常 0-禁用）")
    private Integer status;

    @Schema(description = "第三方绑定提供商列表")
    private List<String> oauthProviders;

    @Schema(description = "第三方绑定数量")
    private Integer oauthBindingCount;

    @Schema(description = "用户积分余额")
    private BigDecimal creditBalance;

    @Schema(description = "最后登录时间")
    private LocalDateTime lastLoginTime;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @Schema(description = "更新时间")
    private LocalDateTime updateTime;
}
