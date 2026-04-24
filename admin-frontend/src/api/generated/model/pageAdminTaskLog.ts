import type { AdminTaskLog } from './adminTaskLog';
import type { OrderItem } from './orderItem';
import type { PageAdminTaskLog as __PageAdminTaskLog } from './pageAdminTaskLog';

/**
 * 响应数据
 */
export interface PageAdminTaskLog {
  records?: AdminTaskLog[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminTaskLog;
  searchCount?: __PageAdminTaskLog;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
