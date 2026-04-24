import type { AdminErrorLog } from './adminErrorLog';
import type { OrderItem } from './orderItem';
import type { PageAdminErrorLog as __PageAdminErrorLog } from './pageAdminErrorLog';

/**
 * 响应数据
 */
export interface PageAdminErrorLog {
  records?: AdminErrorLog[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminErrorLog;
  searchCount?: __PageAdminErrorLog;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
