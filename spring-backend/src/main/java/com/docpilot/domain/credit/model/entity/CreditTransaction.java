package com.docpilot.domain.credit.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

@Schema(description = "积分流水")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("credit_transaction")
public class CreditTransaction extends BaseEntity {

    @Schema(description = "用户ID")
    private Long userId;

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
}
