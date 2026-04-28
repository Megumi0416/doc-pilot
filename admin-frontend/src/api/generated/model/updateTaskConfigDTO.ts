
/**
 * 修改定时任务配置
 */
export interface UpdateTaskConfigDTO {
  /** 任务配置ID */
  id: number;
  /** Cron表达式 */
  cronExpression?: string;
  /** 是否启用：1-启用 0-停用 */
  enabled?: number;
  /** 任务描述 */
  description?: string;
}
