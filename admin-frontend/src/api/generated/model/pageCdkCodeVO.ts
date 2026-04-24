import type { CdkCodeVO } from './cdkCodeVO';
import type { OrderItem } from './orderItem';
import type { PageCdkCodeVO as __PageCdkCodeVO } from './pageCdkCodeVO';

/**
 * 响应数据
 */
export interface PageCdkCodeVO {
  records?: CdkCodeVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageCdkCodeVO;
  searchCount?: __PageCdkCodeVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
