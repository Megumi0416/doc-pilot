import type { AgentInstanceCheckVO } from './agentInstanceCheckVO';

/**
 * 统一响应封装
 */
export interface RAgentInstanceCheckVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentInstanceCheckVO;
}
