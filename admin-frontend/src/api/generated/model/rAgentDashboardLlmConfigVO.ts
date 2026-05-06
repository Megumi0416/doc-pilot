import type { AgentDashboardLlmConfigVO } from './agentDashboardLlmConfigVO';

/**
 * 统一响应封装
 */
export interface RAgentDashboardLlmConfigVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AgentDashboardLlmConfigVO;
}
