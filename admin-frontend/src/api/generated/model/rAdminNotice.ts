import type { AdminNotice } from './adminNotice';

/**
 * 统一响应封装
 */
export interface RAdminNotice {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminNotice;
}
