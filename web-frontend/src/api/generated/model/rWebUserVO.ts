import type { WebUserVO } from './webUserVO';

/**
 * 统一响应封装
 */
export interface RWebUserVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: WebUserVO;
}
