
/**
 * Agent工具调用
 */
export interface AgentToolCallVO {
  /** 内容锚点偏移 */
  anchorOffset?: number;
  /** 工具调用ID */
  id?: string;
  /** 工具名称 */
  name?: string;
  /** 预览内容 */
  preview?: string;
  /** 参数文本 */
  argumentsText?: string;
  /** 创建时间戳 */
  createdAt?: number;
  /** 更新时间戳 */
  updatedAt?: number;
  /** 来源 */
  source?: string;
  /** 状态 */
  status?: string;
  /** 流式索引 */
  streamIndex?: number;
}
