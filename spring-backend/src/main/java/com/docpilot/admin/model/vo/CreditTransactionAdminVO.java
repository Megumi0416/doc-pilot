package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Schema(description = "积分流水（管理端）")
public class CreditTransactionAdminVO {

    @Schema(description = "流水ID")
    private Long id;

    @Schema(description = "用户ID")
    private Long userId;

    @Schema(description = "用户名")
    private String username;

    @Schema(description = "用户昵称")
    private String nickname;

    @Schema(description = "变动类型")
    private String type;

    @Schema(description = "变动数量")
    private BigDecimal amount;

    @Schema(description = "变动前余额")
    private BigDecimal balanceBefore;

    @Schema(description = "变动后余额")
    private BigDecimal balanceAfter;

    @Schema(description = "来源渠道")
    private String source;

    @Schema(description = "关联单号")
    private String referenceId;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "操作人ID")
    private Long operatorId;

    @Schema(description = "操作人用户名")
    private String operatorName;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
