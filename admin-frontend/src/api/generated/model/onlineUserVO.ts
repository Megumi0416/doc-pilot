
/**
 * 在线用户信息
 */
export interface OnlineUserVO {
  /** 用户ID */
  userId?: number;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 头像URL */
  avatar?: string;
  /** 登录IP */
  loginIp?: string;
  /** User-Agent */
  userAgent?: string;
  /** 登录时间 */
  loginTime?: string;
  /** 最后活跃时间 */
  lastActiveTime?: string;
}
