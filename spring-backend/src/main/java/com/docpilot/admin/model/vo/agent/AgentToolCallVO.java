package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Agent工具调用")
public class AgentToolCallVO {

    @Schema(description = "内容锚点偏移")
    private Integer anchorOffset;

    @Schema(description = "工具调用ID")
    private String id;

    @Schema(description = "工具名称")
    private String name;

    @Schema(description = "预览内容")
    private String preview;

    @Schema(description = "参数文本")
    private String argumentsText;

    @Schema(description = "创建时间戳")
    private Long createdAt;

    @Schema(description = "更新时间戳")
    private Long updatedAt;

    @Schema(description = "来源")
    private String source;

    @Schema(description = "状态")
    private String status;

    @Schema(description = "流式索引")
    private Integer streamIndex;
}
