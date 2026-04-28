package com.docpilot.admin.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Schema(description = "更新通知公告")
@Data
public class UpdateNoticeDTO {

    @NotNull(message = "公告ID不能为空")
    @Schema(description = "公告ID")
    private Long id;

    @Schema(description = "公告标题")
    private String title;

    @Schema(description = "公告内容")
    private String content;

    @Schema(description = "公告类型（notice-公告 announcement-通告）")
    private String type;
}
