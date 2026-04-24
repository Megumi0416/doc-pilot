import type { OrderItem } from './orderItem';
import type { PagePermissionBaseVO as __PagePermissionBaseVO } from './pagePermissionBaseVO';
import type { PermissionBaseVO } from './permissionBaseVO';

/**
 * 响应数据
 */
export interface PagePermissionBaseVO {
  records?: PermissionBaseVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PagePermissionBaseVO;
  searchCount?: __PagePermissionBaseVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
