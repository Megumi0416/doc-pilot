
/**
 * Agent流式对话请求
 */
export interface AgentChatStreamDTO {
  /** 会话ID */
  conversationId: number;
  /** 用户消息 */
  message: string;
  /** Hermes API基础地址 */
  baseUrl: string;
  /** Hermes API Key，不会落库 */
  apiKey?: string;
  /** 模型名称 */
  model: string;
}
