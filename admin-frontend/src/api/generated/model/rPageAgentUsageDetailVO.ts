import type { PageAgentUsageDetailVO } from './pageAgentUsageDetailVO';

/**
 * 统一响应封装
 */
export interface RPageAgentUsageDetailVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAgentUsageDetailVO;
}
