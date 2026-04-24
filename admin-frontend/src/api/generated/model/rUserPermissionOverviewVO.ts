import type { UserPermissionOverviewVO } from './userPermissionOverviewVO';

/**
 * 统一响应封装
 */
export interface RUserPermissionOverviewVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: UserPermissionOverviewVO;
}
