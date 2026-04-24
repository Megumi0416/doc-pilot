import type { PagePermissionBaseVO } from './pagePermissionBaseVO';

/**
 * 统一响应封装
 */
export interface RPagePermissionBaseVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PagePermissionBaseVO;
}
