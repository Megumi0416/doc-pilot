import type { AdminOperationLog } from './adminOperationLog';

/**
 * 统一响应封装
 */
export interface RAdminOperationLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminOperationLog;
}
