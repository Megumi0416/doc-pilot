import type { AgentDashboardStatusVO } from './agentDashboardStatusVO';

/**
 * 统一响应封装
 */
export interface RAgentDashboardStatusVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentDashboardStatusVO;
}
