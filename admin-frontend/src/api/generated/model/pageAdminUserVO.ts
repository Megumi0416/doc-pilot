import type { AdminUserVO } from './adminUserVO';
import type { OrderItem } from './orderItem';
import type { PageAdminUserVO as __PageAdminUserVO } from './pageAdminUserVO';

/**
 * 响应数据
 */
export interface PageAdminUserVO {
  records?: AdminUserVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminUserVO;
  searchCount?: __PageAdminUserVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
