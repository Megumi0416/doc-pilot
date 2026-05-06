
/**
 * Agent流式对话请求
 */
export interface AgentChatStreamDTO {
  /** 会话ID */
  conversationId: number;
  /** 用户消息 */
  message: string;
  /** Agent实例ID */
  agentInstanceId: number;
  /** 模型名称，为空时回退到实例默认模型 */
  model?: string;
  /** 临时系统提示词，为空时回退到实例默认系统提示词 */
  temporarySystemPrompt?: string;
}
