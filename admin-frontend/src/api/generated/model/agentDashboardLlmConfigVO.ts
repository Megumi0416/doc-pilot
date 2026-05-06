import type { AgentDashboardEnvVarVO } from './agentDashboardEnvVarVO';
import type { AgentInstanceVO } from './agentInstanceVO';

/**
 * Agent Dashboard LLM配置
 */
export interface AgentDashboardLlmConfigVO {
  instance?: AgentInstanceVO;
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
  /** Dashboard模型信息JSON */
  modelInfoJson?: string;
  /** Dashboard配置JSON */
  configJson?: string;
  /** Dashboard配置Schema JSON */
  schemaJson?: string;
  /** Dashboard环境变量 */
  envVars?: AgentDashboardEnvVarVO[];
}
