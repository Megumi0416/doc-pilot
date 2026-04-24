import type { AdminUserDetails } from './adminUserDetails';

/**
 * 统一响应封装
 */
export interface RAdminUserDetails {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminUserDetails;
}
