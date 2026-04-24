import type { AdminFile } from './adminFile';
import type { OrderItem } from './orderItem';
import type { PageAdminFile as __PageAdminFile } from './pageAdminFile';

/**
 * 响应数据
 */
export interface PageAdminFile {
  records?: AdminFile[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAdminFile;
  searchCount?: __PageAdminFile;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
