package com.docpilot.admin.model.vo.agent;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Schema(description = "Agent会话详情")
public class AgentConversationDetailVO {

    @Schema(description = "会话ID")
    private Long id;

    @Schema(description = "会话标题")
    private String title;

    @Schema(description = "最近使用模型")
    private String model;

    @Schema(description = "最近使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "最近使用的Agent实例名称")
    private String agentInstanceName;

    @Schema(description = "消息数量")
    private Integer messageCount;

    @Schema(description = "最后消息时间")
    private LocalDateTime lastMessageAt;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;

    @Schema(description = "更新时间")
    private LocalDateTime updateTime;

    @Schema(description = "消息列表")
    private List<AgentMessageVO> messages;
}
