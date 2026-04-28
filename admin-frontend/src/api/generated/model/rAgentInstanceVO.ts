import type { AgentInstanceVO } from './agentInstanceVO';

/**
 * 统一响应封装
 */
export interface RAgentInstanceVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentInstanceVO;
}
