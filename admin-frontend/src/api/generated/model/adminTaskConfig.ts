
/**
 * 定时任务配置
 */
export interface AdminTaskConfig {
  /** 主键ID */
  id?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 是否删除（0-未删除，1-已删除） */
  isDeleted?: number;
  /** 任务标识 */
  taskName?: string;
  /** 任务显示名 */
  taskLabel?: string;
  /** 任务分组 */
  taskGroup?: string;
  /** Cron表达式 */
  cronExpression?: string;
  /** 是否启用：1-启用 0-停用 */
  enabled?: number;
  /** 任务描述 */
  description?: string;
  /** 上次执行时间 */
  lastRunTime?: string;
  /** 上次执行状态 */
  lastRunStatus?: string;
}
