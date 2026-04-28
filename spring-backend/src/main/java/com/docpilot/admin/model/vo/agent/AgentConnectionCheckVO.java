package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "Agent连接检测结果")
public class AgentConnectionCheckVO {

    @Schema(description = "是否在线")
    private Boolean online;

    @Schema(description = "检测详情")
    private String detail;

    @Schema(description = "检测时间")
    private LocalDateTime checkedAt;
}
