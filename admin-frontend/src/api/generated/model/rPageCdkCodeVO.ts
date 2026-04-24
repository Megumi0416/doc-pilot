import type { PageCdkCodeVO } from './pageCdkCodeVO';

/**
 * 统一响应封装
 */
export interface RPageCdkCodeVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageCdkCodeVO;
}
