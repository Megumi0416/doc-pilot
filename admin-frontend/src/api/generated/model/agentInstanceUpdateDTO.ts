
/**
 * 更新Agent实例请求
 */
export interface AgentInstanceUpdateDTO {
  /** 实例ID */
  id: number;
  /** 实例名称 */
  name: string;
  /** 实例编码 */
  code: string;
  /** 描述 */
  description?: string;
  /** Hermes API基础地址 */
  baseUrl: string;
  /** Hermes API Key，留空表示不修改 */
  apiKey?: string;
  /** Hermes Dashboard API基础地址 */
  dashboardBaseUrl?: string;
  /** Hermes Dashboard API Key，留空表示不修改 */
  dashboardApiKey?: string;
  /** 默认模型 */
  defaultModel?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 排序值 */
  sortOrder?: number;
}
