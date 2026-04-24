package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "批量生成CDK请求")
public class GenerateCdkDTO {

    @NotNull
    @Min(1)
    @Schema(description = "每张CDK的积分额度", example = "100")
    private Long credits;

    @NotNull
    @Min(1)
    @Max(500)
    @Schema(description = "生成数量", example = "10")
    private Integer count;

    @Schema(description = "备注", example = "内测用户发放")
    private String remark;
}
