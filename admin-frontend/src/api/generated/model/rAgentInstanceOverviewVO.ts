import type { AgentInstanceOverviewVO } from './agentInstanceOverviewVO';

/**
 * 统一响应封装
 */
export interface RAgentInstanceOverviewVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentInstanceOverviewVO;
}
