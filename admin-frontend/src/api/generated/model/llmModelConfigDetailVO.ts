
/**
 * 模型配置详情
 */
export interface LlmModelConfigDetailVO {
  /** 配置ID */
  id?: number;
  /** 提供商标识 */
  provider?: string;
  /** 展示名称 */
  displayName?: string;
  /** 实际模型名称 */
  modelName?: string;
  /** API基础地址 */
  baseUrl?: string;
  /** API Key脱敏展示值 */
  apiKeyMask?: string;
  /** 协议类型 */
  protocolType?: string;
  /** 备注 */
  remark?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 排序值 */
  sortOrder?: number;
  /** 每1k输入token消耗积分 */
  inputPointsPer1kToken?: number;
  /** 每1k输出token消耗积分 */
  outputPointsPer1kToken?: number;
  /** 最近一次发现到的模型列表JSON缓存 */
  lastModelsJson?: string;
  /** 最近一次发现模型时间 */
  lastDiscoveredAt?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
