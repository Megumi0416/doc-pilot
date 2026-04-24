
/**
 * 最近登录记录
 */
export interface StatRecentLoginVO {
  /** 用户名 */
  username?: string;
  /** 登录状态 */
  status?: string;
  /** IP地址 */
  ip?: string;
  /** 登录时间 */
  createTime?: string;
}
