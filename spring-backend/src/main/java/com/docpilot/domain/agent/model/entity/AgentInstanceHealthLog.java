package com.docpilot.domain.agent.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

@Schema(description = "Agent实例健康检测日志")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("agent_instance_health_log")
public class AgentInstanceHealthLog extends BaseEntity {

    @Schema(description = "实例ID")
    private Long agentInstanceId;

    @Schema(description = "检测状态")
    private String status;

    @Schema(description = "延迟（毫秒）")
    private Long latencyMs;

    @Schema(description = "检测信息")
    private String message;

    @Schema(description = "执行检测的管理员ID")
    private Long checkedBy;

    @Schema(description = "检测时间")
    private LocalDateTime checkedAt;
}
