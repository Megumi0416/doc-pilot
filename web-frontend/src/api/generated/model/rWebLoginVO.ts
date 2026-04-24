import type { WebLoginVO } from './webLoginVO';

/**
 * 统一响应封装
 */
export interface RWebLoginVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: WebLoginVO;
}
