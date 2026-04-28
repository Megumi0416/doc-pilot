package com.docpilot.admin.model.dto.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "批量检测Agent实例请求")
public class AgentInstanceBatchCheckDTO {

    @Schema(description = "实例ID列表，留空表示检测全部")
    private List<Long> ids;
}
