import type { RolePermissionFullVO } from './rolePermissionFullVO';

/**
 * 统一响应封装
 */
export interface RRolePermissionFullVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: RolePermissionFullVO;
}
