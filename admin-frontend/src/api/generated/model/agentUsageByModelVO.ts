
/**
 * Agent调试用量按模型聚合
 */
export interface AgentUsageByModelVO {
  /** 模型名称 */
  model?: string;
  /** 消息数 */
  messageCount?: number;
  /** 输入Token */
  totalInputTokens?: number;
  /** 输出Token */
  totalOutputTokens?: number;
  /** Token总和 */
  totalTokens?: number;
  /** 积分消耗 */
  totalCredits?: number;
}
