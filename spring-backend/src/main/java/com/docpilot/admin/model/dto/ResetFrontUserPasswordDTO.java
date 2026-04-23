package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Schema(description = "重置前台用户密码DTO")
@Data
public class ResetFrontUserPasswordDTO {

    @NotBlank(message = "新密码不能为空")
    @Schema(description = "新密码", example = "newPassword123")
    private String password;
}
