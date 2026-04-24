import type { StatApiStatsSlowEndpoint } from './statApiStatsSlowEndpoint';

/**
 * API请求统计
 */
export interface StatApiStatsVO {
  /** 今日请求总数 */
  todayRequests?: number;
  /** 平均响应时间(ms) */
  avgResponseTime?: number;
  /** 错误率（百分比，responseCode >= 400） */
  errorRate?: number;
  /** 慢接口Top5 */
  slowEndpoints?: StatApiStatsSlowEndpoint[];
}
