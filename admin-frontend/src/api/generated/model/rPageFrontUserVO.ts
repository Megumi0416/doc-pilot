import type { PageFrontUserVO } from './pageFrontUserVO';

/**
 * 统一响应封装
 */
export interface RPageFrontUserVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageFrontUserVO;
}
