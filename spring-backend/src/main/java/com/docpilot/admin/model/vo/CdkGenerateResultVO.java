package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "CDK生成结果")
public class CdkGenerateResultVO {

    @Schema(description = "批次号")
    private String batchNo;

    @Schema(description = "生成数量")
    private Integer count;

    @Schema(description = "每张CDK积分额度")
    private Long credits;

    @Schema(description = "生成的CDK列表")
    private List<String> codes;
}
