import type { RoleBaseVO } from './roleBaseVO';

/**
 * 统一响应封装
 */
export interface RRoleBaseVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: RoleBaseVO;
}
