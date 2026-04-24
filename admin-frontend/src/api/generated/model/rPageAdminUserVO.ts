import type { PageAdminUserVO } from './pageAdminUserVO';

/**
 * 统一响应封装
 */
export interface RPageAdminUserVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminUserVO;
}
