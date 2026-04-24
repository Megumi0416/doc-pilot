package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "CDK详情")
public class CdkDetailVO {

    @Schema(description = "CDK ID")
    private Long id;

    @Schema(description = "CDK码")
    private String code;

    @Schema(description = "积分额度")
    private Long credits;

    @Schema(description = "状态")
    private String status;

    @Schema(description = "批次号")
    private String batchNo;

    @Schema(description = "使用者用户ID")
    private Long usedBy;

    @Schema(description = "使用者用户名")
    private String usedUsername;

    @Schema(description = "使用者昵称")
    private String usedNickname;

    @Schema(description = "使用时间")
    private LocalDateTime usedTime;

    @Schema(description = "创建者管理员ID")
    private Long createdBy;

    @Schema(description = "创建者用户名")
    private String createdByName;

    @Schema(description = "备注")
    private String remark;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
