import type { MenuVO } from './menuVO';

/**
 * 统一响应封装
 */
export interface RListMenuVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: MenuVO[];
}
