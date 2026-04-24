import type { PageAdminErrorLog } from './pageAdminErrorLog';

/**
 * 统一响应封装
 */
export interface RPageAdminErrorLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminErrorLog;
}
