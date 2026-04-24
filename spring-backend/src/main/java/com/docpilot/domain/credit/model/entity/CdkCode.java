package com.docpilot.domain.credit.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

@Schema(description = "CDK激活码")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("cdk_code")
public class CdkCode extends BaseEntity {

    @Schema(description = "CDK码")
    private String code;

    @Schema(description = "对应积分额度")
    private Long credits;

    @Schema(description = "状态")
    private String status;

    @Schema(description = "批次号")
    private String batchNo;

    @Schema(description = "使用者用户ID")
    private Long usedBy;

    @Schema(description = "使用时间")
    private LocalDateTime usedTime;

    @Schema(description = "创建者管理员ID")
    private Long createdBy;

    @Schema(description = "备注")
    private String remark;
}
