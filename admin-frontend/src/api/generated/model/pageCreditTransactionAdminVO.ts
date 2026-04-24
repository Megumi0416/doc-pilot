import type { CreditTransactionAdminVO } from './creditTransactionAdminVO';
import type { OrderItem } from './orderItem';
import type { PageCreditTransactionAdminVO as __PageCreditTransactionAdminVO } from './pageCreditTransactionAdminVO';

/**
 * 响应数据
 */
export interface PageCreditTransactionAdminVO {
  records?: CreditTransactionAdminVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageCreditTransactionAdminVO;
  searchCount?: __PageCreditTransactionAdminVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
