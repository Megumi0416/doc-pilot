import type { CreditTransactionVO } from './creditTransactionVO';

/**
 * 分页响应封装
 */
export interface PageResultCreditTransactionVO {
  /** 总记录数 */
  total?: number;
  /** 当前页数据列表 */
  records?: CreditTransactionVO[];
  /** 当前页码 */
  current?: number;
  /** 每页记录数 */
  size?: number;
}
