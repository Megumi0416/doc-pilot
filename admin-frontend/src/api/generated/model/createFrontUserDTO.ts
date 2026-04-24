
/**
 * 创建前台用户DTO
 */
export interface CreateFrontUserDTO {
  /** 用户名 */
  username: string;
  /** 密码 */
  password: string;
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
}
