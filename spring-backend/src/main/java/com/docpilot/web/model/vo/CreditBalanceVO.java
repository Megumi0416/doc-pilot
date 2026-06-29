package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "积分余额")
public class CreditBalanceVO {

    @Schema(description = "当前可用积分")
    private BigDecimal balance;

    @Schema(description = "累计获得积分")
    private BigDecimal totalEarned;

    @Schema(description = "累计消费积分")
    private BigDecimal totalSpent;
}
