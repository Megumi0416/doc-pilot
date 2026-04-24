import type { RoleMenuVO } from './roleMenuVO';

/**
 * 统一响应封装
 */
export interface RRoleMenuVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: RoleMenuVO;
}
