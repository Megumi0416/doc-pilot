
/**
 * 更新Agent实例启用状态请求
 */
export interface AgentInstanceUpdateEnabledDTO {
  /** 实例ID */
  id: number;
  /** 是否启用 */
  enabled: boolean;
}
