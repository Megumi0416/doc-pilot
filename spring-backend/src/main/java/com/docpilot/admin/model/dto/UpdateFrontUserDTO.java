package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Schema(description = "更新前台用户DTO")
@Data
public class UpdateFrontUserDTO {

    @Schema(description = "昵称", example = "前台用户")
    private String nickname;

    @Schema(description = "邮箱", example = "user@example.com")
    private String email;

    @Schema(description = "手机号", example = "13800138000")
    private String phone;

    @Schema(description = "头像URL")
    private String avatar;
}
