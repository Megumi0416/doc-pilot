import type { AdminUserVO } from './adminUserVO';

/**
 * 统一响应封装
 */
export interface RAdminUserVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminUserVO;
}
