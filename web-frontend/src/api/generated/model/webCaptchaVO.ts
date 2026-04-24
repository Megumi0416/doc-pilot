
/**
 * 前台验证码响应
 */
export interface WebCaptchaVO {
  /** 验证码Key */
  captchaKey?: string;
  /** 验证码图片Base64 */
  captchaImage?: string;
  /** 验证码类型 */
  type?: string;
}
