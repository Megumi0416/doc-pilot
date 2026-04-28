package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Schema(description = "Agent消息")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_message")
public class AgentMessage extends BaseEntity {

    @Schema(description = "会话ID")
    private Long conversationId;

    @Schema(description = "消息角色")
    private String role;

    @Schema(description = "主文本内容")
    private String content;

    @Schema(description = "推理文本")
    private String reasoningContent;

    @Schema(description = "工具调用JSON")
    private String toolCallsJson;

    @Schema(description = "消息使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "消息发送时的Agent实例名称快照")
    private String agentInstanceNameSnapshot;

    @Schema(description = "消息使用模型")
    private String model;

    @Schema(description = "错误信息")
    private String errorMessage;

    @Schema(description = "会话内消息顺序")
    private Integer messageOrder;
}
