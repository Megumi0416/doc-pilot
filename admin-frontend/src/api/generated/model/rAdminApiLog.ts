import type { AdminApiLog } from './adminApiLog';

/**
 * 统一响应封装
 */
export interface RAdminApiLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminApiLog;
}
