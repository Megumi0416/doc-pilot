import type { ActivateCdkResultVO } from './activateCdkResultVO';

/**
 * 统一响应封装
 */
export interface RActivateCdkResultVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: ActivateCdkResultVO;
}
