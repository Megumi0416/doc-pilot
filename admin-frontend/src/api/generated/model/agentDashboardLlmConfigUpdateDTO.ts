
/**
 * Agent Dashboard LLM配置更新请求
 */
export interface AgentDashboardLlmConfigUpdateDTO {
  /** Agent实例ID */
  agentInstanceId: number;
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
  /** 系统提示词 */
  systemPrompt?: string;
  /** 输入Token每千积分费率 */
  inputCreditPer1kTokens?: number;
  /** 输出Token每千积分费率 */
  outputCreditPer1kTokens?: number;
  /** 缓存读取Token每千积分费率 */
  cacheReadCreditPer1kTokens?: number;
  /** 缓存写入Token每千积分费率 */
  cacheWriteCreditPer1kTokens?: number;
  /** 是否同步到Dashboard配置 */
  applyToDashboard?: boolean;
}
