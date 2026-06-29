package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "CDK激活结果")
public class ActivateCdkResultVO {

    @Schema(description = "本次充值积分")
    private BigDecimal creditedAmount;

    @Schema(description = "当前可用积分")
    private BigDecimal balance;

    @Schema(description = "累计获得积分")
    private BigDecimal totalEarned;

    @Schema(description = "累计消费积分")
    private BigDecimal totalSpent;
}
