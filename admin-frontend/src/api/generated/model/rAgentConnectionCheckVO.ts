import type { AgentConnectionCheckVO } from './agentConnectionCheckVO';

/**
 * 统一响应封装
 */
export interface RAgentConnectionCheckVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentConnectionCheckVO;
}
