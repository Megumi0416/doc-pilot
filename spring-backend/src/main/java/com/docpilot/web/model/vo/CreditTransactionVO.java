package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Schema(description = "积分流水记录")
public class CreditTransactionVO {

    @Schema(description = "流水ID")
    private Long id;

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

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
