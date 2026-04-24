import type { AdminApiLog } from './adminApiLog';
import type { OrderItem } from './orderItem';
import type { PageAdminApiLog as __PageAdminApiLog } from './pageAdminApiLog';

/**
 * 响应数据
 */
export interface PageAdminApiLog {
  records?: AdminApiLog[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminApiLog;
  searchCount?: __PageAdminApiLog;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
