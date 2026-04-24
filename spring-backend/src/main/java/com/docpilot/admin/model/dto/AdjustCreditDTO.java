package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "管理员调整积分请求")
public class AdjustCreditDTO {

    @NotNull
    @Schema(description = "目标用户ID", example = "1")
    private Long userId;

    @NotNull
    @Schema(description = "调整数量（正数增加，负数扣减）", example = "100")
    private Long amount;

    @NotBlank
    @Schema(description = "调整原因", example = "补偿用户反馈问题")
    private String reason;
}
