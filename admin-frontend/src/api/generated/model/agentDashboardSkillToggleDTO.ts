
/**
 * Agent Dashboard Skill开关请求
 */
export interface AgentDashboardSkillToggleDTO {
  /** Agent实例ID */
  agentInstanceId: number;
  /** Skill名称 */
  name: string;
  /** 是否启用 */
  enabled: boolean;
}
