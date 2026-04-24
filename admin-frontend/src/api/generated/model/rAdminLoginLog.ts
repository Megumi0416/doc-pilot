import type { AdminLoginLog } from './adminLoginLog';

/**
 * 统一响应封装
 */
export interface RAdminLoginLog {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminLoginLog;
}
