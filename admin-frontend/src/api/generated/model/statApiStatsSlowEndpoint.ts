
/**
 * 慢接口条目
 */
export interface StatApiStatsSlowEndpoint {
  /** 请求方法 */
  method?: string;
  /** 请求路径 */
  path?: string;
  /** 平均耗时(ms) */
  avgDuration?: number;
  /** 请求次数 */
  count?: number;
}
