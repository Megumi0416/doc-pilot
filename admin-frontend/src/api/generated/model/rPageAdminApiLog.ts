import type { PageAdminApiLog } from './pageAdminApiLog';

/**
 * 统一响应封装
 */
export interface RPageAdminApiLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminApiLog;
}
