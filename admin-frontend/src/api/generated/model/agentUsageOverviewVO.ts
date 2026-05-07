
/**
 * Agent调试用量概览
 */
export interface AgentUsageOverviewVO {
  /** 对话数量 */
  conversationCount?: number;
  /** 消息数量 */
  messageCount?: number;
  /** 输入Token总量 */
  totalInputTokens?: number;
  /** 输出Token总量 */
  totalOutputTokens?: number;
  /** 缓存读取Token总量 */
  totalCacheReadTokens?: number;
  /** 缓存写入Token总量 */
  totalCacheWriteTokens?: number;
  /** 推理Token总量 */
  totalReasoningTokens?: number;
  /** Token总和 */
  totalTokens?: number;
  /** 积分消耗总和 */
  totalCredits?: number;
}
