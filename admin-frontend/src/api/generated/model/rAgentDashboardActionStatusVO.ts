import type { AgentDashboardActionStatusVO } from './agentDashboardActionStatusVO';

/**
 * 统一响应封装
 */
export interface RAgentDashboardActionStatusVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentDashboardActionStatusVO;
}
