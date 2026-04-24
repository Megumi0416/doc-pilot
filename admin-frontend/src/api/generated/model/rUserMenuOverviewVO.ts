import type { UserMenuOverviewVO } from './userMenuOverviewVO';

/**
 * 统一响应封装
 */
export interface RUserMenuOverviewVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: UserMenuOverviewVO;
}
