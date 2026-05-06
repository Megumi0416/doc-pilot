
/**
 * Agent Dashboard日志
 */
export interface AgentDashboardLogVO {
  /** 日志文件 */
  file?: string;
  /** 日志行 */
  lines?: string[];
  /** 原始JSON */
  rawJson?: string;
}
