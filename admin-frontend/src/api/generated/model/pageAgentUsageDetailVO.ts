import type { AgentUsageDetailVO } from './agentUsageDetailVO';
import type { OrderItem } from './orderItem';
import type { PageAgentUsageDetailVO as __PageAgentUsageDetailVO } from './pageAgentUsageDetailVO';

/**
 * 响应数据
 */
export interface PageAgentUsageDetailVO {
  records?: AgentUsageDetailVO[];
  total?: number;
  size?: number;
  current?: number;
  orders?: OrderItem[];
  optimizeCountSql?: __PageAgentUsageDetailVO;
  searchCount?: __PageAgentUsageDetailVO;
  optimizeJoinOfCountSql?: boolean;
  maxLimit?: number;
  countId?: string;
  pages?: number;
}
