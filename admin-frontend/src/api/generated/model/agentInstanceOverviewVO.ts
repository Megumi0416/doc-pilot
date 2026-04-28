
/**
 * Agent实例概览统计
 */
export interface AgentInstanceOverviewVO {
  /** 实例总数 */
  totalCount?: number;
  /** 健康实例数 */
  healthyCount?: number;
  /** 异常实例数 */
  abnormalCount?: number;
  /** 今日会话数 */
  todayConversationCount?: number;
  /** 今日消息数 */
  todayMessageCount?: number;
  /** 平均延迟（毫秒） */
  averageLatencyMs?: number;
}
