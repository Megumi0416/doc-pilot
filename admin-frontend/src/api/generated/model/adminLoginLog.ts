
/**
 * 登录日志
 */
export interface AdminLoginLog {
  /** 主键ID */
  id?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 是否删除（0-未删除，1-已删除） */
  isDeleted?: number;
  /** 用户名 */
  username?: string;
  /** 登录状态（success-成功 failed-失败 locked-锁定 disabled-禁用） */
  status?: string;
  /** IP地址 */
  ip?: string;
  /** User-Agent */
  userAgent?: string;
  /** 登录消息 */
  message?: string;
}
