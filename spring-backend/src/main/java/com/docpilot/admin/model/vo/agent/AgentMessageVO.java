package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Schema(description = "Agent消息")
public class AgentMessageVO {

    @Schema(description = "消息ID")
    private Long id;

    @Schema(description = "角色")
    private String role;

    @Schema(description = "主文本内容")
    private String content;

    @Schema(description = "推理文本")
    private String reasoningContent;

    @Schema(description = "工具调用")
    private List<AgentToolCallVO> toolCalls;

    @Schema(description = "消息使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "消息使用的Agent实例名称快照")
    private String agentInstanceNameSnapshot;

    @Schema(description = "模型")
    private String model;

    @Schema(description = "错误信息")
    private String errorMessage;

    @Schema(description = "会话内顺序")
    private Integer messageOrder;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
