package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "CDK激活结果")
public class ActivateCdkResultVO {

    @Schema(description = "本次充值积分")
    private Long creditedAmount;

    @Schema(description = "当前可用积分")
    private Long balance;

    @Schema(description = "累计获得积分")
    private Long totalEarned;

    @Schema(description = "累计消费积分")
    private Long totalSpent;
}
