
/**
 * 批量检测Agent实例请求
 */
export interface AgentInstanceBatchCheckDTO {
  /** 实例ID列表，留空表示检测全部 */
  ids?: number[];
}
