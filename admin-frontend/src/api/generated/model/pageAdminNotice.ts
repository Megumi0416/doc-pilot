import type { AdminNotice } from './adminNotice';
import type { OrderItem } from './orderItem';
import type { PageAdminNotice as __PageAdminNotice } from './pageAdminNotice';

/**
 * 响应数据
 */
export interface PageAdminNotice {
  records?: AdminNotice[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminNotice;
  searchCount?: __PageAdminNotice;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
