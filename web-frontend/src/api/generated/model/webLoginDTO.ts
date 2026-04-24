
/**
 * 前台登录请求参数
 */
export interface WebLoginDTO {
  /** 用户名 */
  username: string;
  /** 密码 */
  password: string;
  /** 验证码Key */
  captchaKey: string;
  /** 验证码答案 */
  captchaCode: string;
}
