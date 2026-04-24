import type { RoleBaseVO } from './roleBaseVO';

/**
 * 统一响应封装
 */
export interface RListRoleBaseVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: RoleBaseVO[];
}
