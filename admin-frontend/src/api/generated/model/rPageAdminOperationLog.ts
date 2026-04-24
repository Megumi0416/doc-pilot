import type { PageAdminOperationLog } from './pageAdminOperationLog';

/**
 * 统一响应封装
 */
export interface RPageAdminOperationLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminOperationLog;
}
