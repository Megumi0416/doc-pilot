import type { PageResultCreditTransactionVO } from './pageResultCreditTransactionVO';

/**
 * 统一响应封装
 */
export interface RPageResultCreditTransactionVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageResultCreditTransactionVO;
}
