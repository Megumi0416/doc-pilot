
/**
 * Agent实例健康检测结果
 */
export interface AgentInstanceCheckVO {
  /** 实例ID */
  id?: number;
  /** 实例名称 */
  name?: string;
  /** 实例编码 */
  code?: string;
  /** Hermes API基础地址 */
  baseUrl?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 健康状态 */
  healthStatus?: string;
  /** 检测信息 */
  message?: string;
  /** Dashboard检测信息 */
  dashboardMessage?: string;
  /** 检测时间 */
  checkedAt?: string;
  /** 延迟（毫秒） */
  latencyMs?: number;
}
