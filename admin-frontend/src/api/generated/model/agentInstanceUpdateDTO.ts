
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
  /** 模型名称 */
  modelName?: string;
  /** 模型Provider */
  modelProvider?: string;
  /** 模型Provider Base URL */
  modelBaseUrl?: string;
  /** 模型API模式 */
  modelApiMode?: string;
  /** 模型上下文窗口长度 */
  modelContextLength?: number;
  /** 模型扩展配置JSON */
  modelConfigJson?: string;
  /** 输入Token每千积分费率 */
  inputCreditPer1kTokens?: number;
  /** 输出Token每千积分费率 */
  outputCreditPer1kTokens?: number;
  /** 缓存读取Token每千积分费率 */
  cacheReadCreditPer1kTokens?: number;
  /** 缓存写入Token每千积分费率 */
  cacheWriteCreditPer1kTokens?: number;
  /** 系统提示词 */
  systemPrompt?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 排序值 */
  sortOrder?: number;
}
