package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Schema(description = "更新前台用户状态DTO")
@Data
public class UpdateFrontUserStatusDTO {

    @NotNull(message = "用户ID不能为空")
    @Schema(description = "用户ID", example = "1")
    private Long id;

    @NotNull(message = "状态不能为空")
    @Schema(description = "状态（1-正常 0-禁用）", example = "1")
    private Integer status;
}
