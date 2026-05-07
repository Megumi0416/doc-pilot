
/**
 * Agent调试用量每日趋势
 */
export interface AgentUsageDailyTrendVO {
  /** 日期 */
  date?: string;
  /** 当日消息数 */
  messageCount?: number;
  /** 当日Token总量 */
  totalTokens?: number;
  /** 当日积分消耗 */
  totalCredits?: number;
}
