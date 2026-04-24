
/**
 * 每日登录趋势
 */
export interface StatLoginTrendVO {
  /** 日期，格式 MM-dd */
  date?: string;
  /** 成功登录次数 */
  successCount?: number;
  /** 失败登录次数 */
  failedCount?: number;
}
