
/**
 * 图形验证码响应
 */
export interface CaptchaVO {
  /** 验证码唯一标识key */
  captchaKey?: string;
  /** 验证码图片Base64编码 */
  captchaImage?: string;
  /** 验证码类型 */
  type?: string;
}
