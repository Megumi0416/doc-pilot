
/**
 * Agent Dashboard环境变量更新请求
 */
export interface AgentDashboardEnvUpdateDTO {
  /** Agent实例ID */
  agentInstanceId: number;
  /** 环境变量Key */
  key: string;
  /** 环境变量值 */
  value: string;
}
