
/**
 * 用户信息VO
 */
export interface AdminUserVO {
  /** 用户ID */
  id?: number;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 邮箱 */
  email?: string;
  /** 手机号 */
  phone?: string;
  /** 头像URL */
  avatar?: string;
  /** 状态（1-正常 0-禁用） */
  status?: number;
  /** 是否超级管理员（1-是 0-否） */
  isSuperuser?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
