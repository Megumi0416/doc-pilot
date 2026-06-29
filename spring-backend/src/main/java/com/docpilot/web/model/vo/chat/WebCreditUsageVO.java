package com.docpilot.web.model.vo.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "Web端Agent积分用量")
public class WebCreditUsageVO {

    @Schema(description = "输入Token积分")
    private BigDecimal inputCredits;

    @Schema(description = "输出Token积分")
    private BigDecimal outputCredits;

    @Schema(description = "缓存读取Token积分")
    private BigDecimal cacheReadCredits;

    @Schema(description = "缓存写入Token积分")
    private BigDecimal cacheWriteCredits;

    @Schema(description = "总积分")
    private BigDecimal totalCredits;
}
