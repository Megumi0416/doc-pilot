package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Schema(description = "重置前台用户密码DTO")
@Data
public class ResetFrontUserPasswordDTO {

    @NotNull(message = "用户ID不能为空")
    @Schema(description = "用户ID", example = "1")
    private Long id;

    @NotBlank(message = "新密码不能为空")
    @Schema(description = "新密码", example = "newPassword123")
    private String password;
}
