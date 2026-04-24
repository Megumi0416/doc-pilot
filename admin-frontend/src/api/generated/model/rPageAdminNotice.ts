import type { PageAdminNotice } from './pageAdminNotice';

/**
 * 统一响应封装
 */
export interface RPageAdminNotice {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminNotice;
}
