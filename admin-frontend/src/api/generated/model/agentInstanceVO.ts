
/**
 * Agent实例信息
 */
export interface AgentInstanceVO {
  /** 实例ID */
  id?: number;
  /** 实例名称 */
  name?: string;
  /** 实例编码 */
  code?: string;
  /** 描述 */
  description?: string;
  /** Hermes API基础地址 */
  baseUrl?: string;
  /** API Key脱敏展示值 */
  apiKeyMask?: string;
  /** 默认模型 */
  defaultModel?: string;
  /** Hermes Dashboard API基础地址 */
  dashboardBaseUrl?: string;
  /** Dashboard API Key脱敏展示值 */
  dashboardApiKeyMask?: string;
  /** 最近Dashboard检测时间 */
  lastDashboardCheckedAt?: string;
  /** 最近Dashboard检测延迟（毫秒） */
  lastDashboardLatencyMs?: number;
  /** 最近Dashboard检测信息 */
  lastDashboardMessage?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 健康状态 */
  healthStatus?: string;
  /** 最近健康检测时间 */
  lastHealthCheckedAt?: string;
  /** 最近健康检测延迟（毫秒） */
  lastHealthLatencyMs?: number;
  /** 最近健康检测信息 */
  lastHealthMessage?: string;
  /** 排序值 */
  sortOrder?: number;
  /** 今日会话数 */
  todayConversationCount?: number;
  /** 今日消息数 */
  todayMessageCount?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
