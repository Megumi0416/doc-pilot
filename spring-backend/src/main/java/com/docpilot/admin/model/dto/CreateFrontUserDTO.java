package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Schema(description = "创建前台用户DTO")
@Data
public class CreateFrontUserDTO {

    @NotBlank(message = "用户名不能为空")
    @Schema(description = "用户名", example = "web_user")
    private String username;

    @NotBlank(message = "密码不能为空")
    @Schema(description = "密码", example = "user123456")
    private String password;

    @Schema(description = "昵称", example = "前台用户")
    private String nickname;

    @Schema(description = "邮箱", example = "user@example.com")
    private String email;

    @Schema(description = "手机号", example = "13800138000")
    private String phone;

    @Schema(description = "头像URL")
    private String avatar;

    @Schema(description = "状态（1-正常 0-禁用）")
    private Integer status = 1;
}
