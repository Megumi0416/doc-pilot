package com.docpilot.web.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "前台注册请求参数")
public class WebRegisterDTO {

    @Schema(description = "用户名", example = "alice")
    @NotBlank(message = "用户名不能为空")
    private String username;

    @Schema(description = "密码", example = "123456")
    @NotBlank(message = "密码不能为空")
    private String password;

    @Schema(description = "确认密码", example = "123456")
    @NotBlank(message = "确认密码不能为空")
    private String confirmPassword;

    @Schema(description = "昵称", example = "Alice")
    @NotBlank(message = "昵称不能为空")
    private String nickname;

    @Schema(description = "邮箱", example = "alice@example.com")
    private String email;

    @Schema(description = "手机号", example = "13800000000")
    private String phone;

    @Schema(description = "验证码Key", example = "a1b2c3d4")
    @NotBlank(message = "验证码Key不能为空")
    private String captchaKey;

    @Schema(description = "验证码答案", example = "1234")
    @NotBlank(message = "验证码不能为空")
    private String captchaCode;
}
