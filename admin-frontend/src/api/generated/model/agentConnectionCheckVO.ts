
/**
 * Agent连接检测结果
 */
export interface AgentConnectionCheckVO {
  /** 是否在线 */
  online?: boolean;
  /** 检测详情 */
  detail?: string;
  /** 检测时间 */
  checkedAt?: string;
}
