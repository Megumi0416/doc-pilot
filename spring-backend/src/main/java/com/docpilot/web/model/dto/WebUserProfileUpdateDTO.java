package com.docpilot.web.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "修改当前用户基本信息请求参数")
public class WebUserProfileUpdateDTO {

    @Schema(description = "昵称", example = "Megumi0416")
    @Size(max = 50, message = "昵称长度不能超过50")
    private String nickname;

    @Schema(description = "邮箱", example = "3249635133@qq.com")
    @Email(message = "邮箱格式不正确")
    @Size(max = 100, message = "邮箱长度不能超过100")
    private String email;

    @Schema(description = "手机号", example = "13800000000")
    @Size(max = 20, message = "手机号长度不能超过20")
    private String phone;

    @Schema(description = "头像地址", example = "https://example.com/avatar.jpg")
    @Size(max = 255, message = "头像地址长度不能超过255")
    private String avatar;
}