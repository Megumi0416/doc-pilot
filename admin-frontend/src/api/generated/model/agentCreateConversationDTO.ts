
/**
 * 创建Agent会话请求
 */
export interface AgentCreateConversationDTO {
  /** 会话标题 */
  title?: string;
  /** 默认模型 */
  model?: string;
}
