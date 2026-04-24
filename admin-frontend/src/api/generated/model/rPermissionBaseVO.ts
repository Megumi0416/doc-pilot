import type { PermissionBaseVO } from './permissionBaseVO';

/**
 * 统一响应封装
 */
export interface RPermissionBaseVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PermissionBaseVO;
}
