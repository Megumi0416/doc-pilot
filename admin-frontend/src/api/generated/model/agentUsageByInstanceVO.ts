
/**
 * Agent调试用量按实例聚合
 */
export interface AgentUsageByInstanceVO {
  /** Agent实例ID */
  agentInstanceId?: number;
  /** Agent实例名称 */
  agentInstanceName?: string;
  /** 消息数 */
  messageCount?: number;
  /** Token总和 */
  totalTokens?: number;
  /** 积分消耗 */
  totalCredits?: number;
}
