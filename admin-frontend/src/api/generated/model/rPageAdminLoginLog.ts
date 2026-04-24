import type { PageAdminLoginLog } from './pageAdminLoginLog';

/**
 * 统一响应封装
 */
export interface RPageAdminLoginLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminLoginLog;
}
