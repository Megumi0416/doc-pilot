
/**
 * 登录请求参数
 */
export interface LoginDTO {
  /** 用户名 */
  username: string;
  /** 密码 */
  password: string;
  /** 验证码key（获取验证码时返回） */
  captchaKey: string;
  /** 验证码答案 */
  captchaCode: string;
}
