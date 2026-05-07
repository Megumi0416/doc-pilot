import type { AgentUsageOverviewVO } from './agentUsageOverviewVO';

/**
 * 统一响应封装
 */
export interface RAgentUsageOverviewVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentUsageOverviewVO;
}
