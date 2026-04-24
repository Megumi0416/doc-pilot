import type { AdminErrorLog } from './adminErrorLog';

/**
 * 统一响应封装
 */
export interface RAdminErrorLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminErrorLog;
}
