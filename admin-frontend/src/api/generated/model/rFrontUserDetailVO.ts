import type { FrontUserDetailVO } from './frontUserDetailVO';

/**
 * 统一响应封装
 */
export interface RFrontUserDetailVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: FrontUserDetailVO;
}
