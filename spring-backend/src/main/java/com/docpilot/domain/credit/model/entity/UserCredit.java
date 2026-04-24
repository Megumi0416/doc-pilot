package com.docpilot.domain.credit.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Schema(description = "用户积分账户")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("user_credit")
public class UserCredit extends BaseEntity {

    @Schema(description = "用户ID")
    private Long userId;

    @Schema(description = "当前可用积分")
    private Long balance;

    @Schema(description = "累计获得积分")
    private Long totalEarned;

    @Schema(description = "累计消费积分")
    private Long totalSpent;
}
