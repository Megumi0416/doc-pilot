import type { WebCaptchaVO } from './webCaptchaVO';

/**
 * 统一响应封装
 */
export interface RWebCaptchaVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: WebCaptchaVO;
}
