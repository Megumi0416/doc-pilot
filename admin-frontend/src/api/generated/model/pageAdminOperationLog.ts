import type { AdminOperationLog } from './adminOperationLog';
import type { OrderItem } from './orderItem';
import type { PageAdminOperationLog as __PageAdminOperationLog } from './pageAdminOperationLog';

/**
 * 响应数据
 */
export interface PageAdminOperationLog {
  records?: AdminOperationLog[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminOperationLog;
  searchCount?: __PageAdminOperationLog;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
