
/**
 * Agent积分消耗统计
 */
export interface AgentCreditUsageVO {
  /** 输入Token积分 */
  inputCredits?: number;
  /** 输出Token积分 */
  outputCredits?: number;
  /** 缓存读取Token积分 */
  cacheReadCredits?: number;
  /** 缓存写入Token积分 */
  cacheWriteCredits?: number;
  /** 总积分 */
  totalCredits?: number;
}
