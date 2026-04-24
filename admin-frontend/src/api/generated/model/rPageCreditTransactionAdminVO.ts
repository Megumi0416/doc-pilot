import type { PageCreditTransactionAdminVO } from './pageCreditTransactionAdminVO';

/**
 * 统一响应封装
 */
export interface RPageCreditTransactionAdminVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageCreditTransactionAdminVO;
}
