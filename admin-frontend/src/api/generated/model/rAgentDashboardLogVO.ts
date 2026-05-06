import type { AgentDashboardLogVO } from './agentDashboardLogVO';

/**
 * 统一响应封装
 */
export interface RAgentDashboardLogVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentDashboardLogVO;
}
