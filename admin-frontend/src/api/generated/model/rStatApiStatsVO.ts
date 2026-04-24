import type { StatApiStatsVO } from './statApiStatsVO';

/**
 * 统一响应封装
 */
export interface RStatApiStatsVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: StatApiStatsVO;
}
