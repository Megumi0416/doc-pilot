import type { CreditBalanceVO } from './creditBalanceVO';

/**
 * 统一响应封装
 */
export interface RCreditBalanceVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: CreditBalanceVO;
}
