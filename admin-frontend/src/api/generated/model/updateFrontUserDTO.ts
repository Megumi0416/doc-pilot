
/**
 * 更新前台用户DTO
 */
export interface UpdateFrontUserDTO {
  /** 用户ID */
  id: number;
  /** 昵称 */
  nickname?: string;
  /** 邮箱 */
  email?: string;
  /** 手机号 */
  phone?: string;
  /** 头像URL */
  avatar?: string;
}
