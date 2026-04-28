
/**
 * Agent会话摘要
 */
export interface AgentConversationSummaryVO {
  /** 会话ID */
  id?: number;
  /** 会话标题 */
  title?: string;
  /** 最近使用模型 */
  model?: string;
  /** 最近使用的Agent实例ID */
  agentInstanceId?: number;
  /** 最近使用的Agent实例名称 */
  agentInstanceName?: string;
  /** 消息数量 */
  messageCount?: number;
  /** 最后消息时间 */
  lastMessageAt?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
