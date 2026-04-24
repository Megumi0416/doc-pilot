import type { StatOverviewVO } from './statOverviewVO';

/**
 * 统一响应封装
 */
export interface RStatOverviewVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: StatOverviewVO;
}
