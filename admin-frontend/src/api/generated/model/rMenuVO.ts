import type { MenuVO } from './menuVO';

/**
 * 统一响应封装
 */
export interface RMenuVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: MenuVO;
}
