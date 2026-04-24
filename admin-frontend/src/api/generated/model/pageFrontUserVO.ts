import type { FrontUserVO } from './frontUserVO';
import type { OrderItem } from './orderItem';
import type { PageFrontUserVO as __PageFrontUserVO } from './pageFrontUserVO';

/**
 * 响应数据
 */
export interface PageFrontUserVO {
  records?: FrontUserVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageFrontUserVO;
  searchCount?: __PageFrontUserVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
