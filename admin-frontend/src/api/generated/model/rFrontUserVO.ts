import type { FrontUserVO } from './frontUserVO';

/**
 * 统一响应封装
 */
export interface RFrontUserVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: FrontUserVO;
}
