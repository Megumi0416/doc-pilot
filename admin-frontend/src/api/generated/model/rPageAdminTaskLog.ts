import type { PageAdminTaskLog } from './pageAdminTaskLog';

/**
 * 统一响应封装
 */
export interface RPageAdminTaskLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminTaskLog;
}
