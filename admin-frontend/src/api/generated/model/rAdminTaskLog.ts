import type { AdminTaskLog } from './adminTaskLog';

/**
 * 统一响应封装
 */
export interface RAdminTaskLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminTaskLog;
}
