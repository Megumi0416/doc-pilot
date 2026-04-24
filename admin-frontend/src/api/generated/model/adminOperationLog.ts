
/**
 * 操作审计日志
 */
export interface AdminOperationLog {
  /** 主键ID */
  id?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 是否删除（0-未删除，1-已删除） */
  isDeleted?: number;
  /** 用户ID */
  userId?: number;
  /** 用户名 */
  username?: string;
  /** 操作模块 */
  module?: string;
  /** 操作类型 */
  operation?: string;
  /** 方法名 */
  methodName?: string;
  /** 请求参数 */
  requestParams?: string;
  /** 操作前数据 */
  oldData?: string;
  /** 操作后数据 */
  newData?: string;
  /** IP地址 */
  ip?: string;
}
