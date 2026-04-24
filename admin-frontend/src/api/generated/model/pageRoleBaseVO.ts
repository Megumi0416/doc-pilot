import type { OrderItem } from './orderItem';
import type { PageRoleBaseVO as __PageRoleBaseVO } from './pageRoleBaseVO';
import type { RoleBaseVO } from './roleBaseVO';

/**
 * 响应数据
 */
export interface PageRoleBaseVO {
  records?: RoleBaseVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageRoleBaseVO;
  searchCount?: __PageRoleBaseVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
