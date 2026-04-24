import type { RVoidData } from './rVoidData';

/**
 * 统一响应封装
 */
export interface RVoid {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: RVoidData;
}
