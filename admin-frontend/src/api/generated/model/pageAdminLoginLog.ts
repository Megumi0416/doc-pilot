import type { AdminLoginLog } from './adminLoginLog';
import type { OrderItem } from './orderItem';
import type { PageAdminLoginLog as __PageAdminLoginLog } from './pageAdminLoginLog';

/**
 * 响应数据
 */
export interface PageAdminLoginLog {
  records?: AdminLoginLog[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminLoginLog;
  searchCount?: __PageAdminLoginLog;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
