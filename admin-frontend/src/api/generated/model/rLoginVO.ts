import type { LoginVO } from './loginVO';

/**
 * 统一响应封装
 */
export interface RLoginVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: LoginVO;
}
