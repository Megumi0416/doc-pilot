package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Schema(description = "修改定时任务配置")
@Data
public class UpdateTaskConfigDTO {

    @NotNull(message = "任务配置ID不能为空")
    @Schema(description = "任务配置ID")
    private Long id;

    @Schema(description = "Cron表达式")
    private String cronExpression;

    @Schema(description = "是否启用：1-启用 0-停用")
    private Integer enabled;

    @Schema(description = "任务描述")
    private String description;
}
