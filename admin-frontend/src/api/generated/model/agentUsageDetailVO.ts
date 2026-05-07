
/**
 * Agent调试用量明细
 */
export interface AgentUsageDetailVO {
  /** 明细ID */
  id?: number;
  /** 会话ID */
  conversationId?: number;
  /** 归属类型 */
  ownerType?: string;
  /** 归属主体ID */
  ownerId?: number;
  /** Agent实例ID */
  agentInstanceId?: number;
  /** Agent实例名称快照 */
  agentInstanceNameSnapshot?: string;
  /** 模型 */
  model?: string;
  /** 输入Token */
  inputTokens?: number;
  /** 输出Token */
  outputTokens?: number;
  /** 缓存读取Token */
  cacheReadTokens?: number;
  /** 缓存写入Token */
  cacheWriteTokens?: number;
  /** Token总和 */
  totalTokens?: number;
  /** 输入积分 */
  inputCredits?: number;
  /** 输出积分 */
  outputCredits?: number;
  /** 缓存读取积分 */
  cacheReadCredits?: number;
  /** 缓存写入积分 */
  cacheWriteCredits?: number;
  /** 总积分 */
  totalCredits?: number;
  /** 用量状态 */
  usageStatus?: string;
  /** 计费状态 */
  billingStatus?: string;
  /** 创建时间 */
  createTime?: string;
}
