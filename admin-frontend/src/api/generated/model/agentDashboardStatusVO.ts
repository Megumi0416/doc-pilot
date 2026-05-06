
/**
 * Agent Dashboard状态
 */
export interface AgentDashboardStatusVO {
  /** Agent实例ID */
  agentInstanceId?: number;
  /** Agent实例名称 */
  agentName?: string;
  /** Dashboard地址 */
  dashboardBaseUrl?: string;
  /** 检测时间 */
  checkedAt?: string;
  /** 检测延迟毫秒 */
  latencyMs?: number;
  /** Hermes版本 */
  version?: string;
  /** Hermes Home */
  hermesHome?: string;
  /** 配置文件路径 */
  configPath?: string;
  /** Gateway是否运行 */
  gatewayRunning?: boolean;
  /** Gateway状态 */
  gatewayState?: string;
  /** Gateway健康检查地址 */
  gatewayHealthUrl?: string;
  /** Gateway退出原因 */
  gatewayExitReason?: string;
  /** Gateway更新时间 */
  gatewayUpdatedAt?: string;
  /** 活跃会话数 */
  activeSessions?: number;
  /** 原始JSON */
  rawJson?: string;
}
