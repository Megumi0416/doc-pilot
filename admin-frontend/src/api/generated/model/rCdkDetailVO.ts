import type { CdkDetailVO } from './cdkDetailVO';

/**
 * 统一响应封装
 */
export interface RCdkDetailVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: CdkDetailVO;
}
