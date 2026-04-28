package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

@Schema(description = "Agent会话")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_conversation")
public class AgentConversation extends BaseEntity {

    @Schema(description = "会话归属类型")
    private String ownerType;

    @Schema(description = "归属主体ID")
    private Long ownerId;

    @Schema(description = "会话场景")
    private String scene;

    @Schema(description = "会话标题")
    private String title;

    @Schema(description = "最近使用模型")
    private String model;

    @Schema(description = "最近使用的Agent实例ID")
    private Long agentInstanceId;

    @Schema(description = "消息数量")
    private Integer messageCount;

    @Schema(description = "最后消息时间")
    private LocalDateTime lastMessageAt;
}
