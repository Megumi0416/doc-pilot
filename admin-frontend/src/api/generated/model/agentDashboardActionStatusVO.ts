
/**
 * Agent Dashboard后台动作状态
 */
export interface AgentDashboardActionStatusVO {
  /** 动作名称 */
  name?: string;
  /** 是否运行中 */
  running?: boolean;
  /** 退出码 */
  exitCode?: number;
  /** 进程ID */
  pid?: number;
  /** 日志行 */
  lines?: string[];
  /** 原始JSON */
  rawJson?: string;
}
