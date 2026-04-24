
/**
 * 前台注册请求参数
 */
export interface WebRegisterDTO {
  /** 用户名 */
  username: string;
  /** 密码 */
  password: string;
  /** 确认密码 */
  confirmPassword: string;
  /** 昵称 */
  nickname: string;
  /** 邮箱 */
  email?: string;
  /** 手机号 */
  phone?: string;
  /** 验证码Key */
  captchaKey: string;
  /** 验证码答案 */
  captchaCode: string;
}
