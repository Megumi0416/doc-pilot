import type { CaptchaVO } from './captchaVO';

/**
 * 统一响应封装
 */
export interface RCaptchaVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: CaptchaVO;
}
