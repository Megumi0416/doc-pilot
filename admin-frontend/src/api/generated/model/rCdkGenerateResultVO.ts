import type { CdkGenerateResultVO } from './cdkGenerateResultVO';

/**
 * 统一响应封装
 */
export interface RCdkGenerateResultVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: CdkGenerateResultVO;
}
