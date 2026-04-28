
/**
 * 创建Agent会话请求
 */
export interface AgentCreateConversationDTO {
  /** 会话标题 */
  title?: string;
  /** Agent实例ID */
  agentInstanceId: number;
  /** 默认模型 */
  model?: string;
}
