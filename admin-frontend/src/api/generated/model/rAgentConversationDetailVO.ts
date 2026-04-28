import type { AgentConversationDetailVO } from './agentConversationDetailVO';

/**
 * 统一响应封装
 */
export interface RAgentConversationDetailVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentConversationDetailVO;
}
