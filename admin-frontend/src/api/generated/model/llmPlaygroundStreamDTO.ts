import type { LlmPlaygroundMessageDTO } from './llmPlaygroundMessageDTO';

/**
 * 模型 Playground 流式对话请求
 */
export interface LlmPlaygroundStreamDTO {
  /** 模型配置ID */
  modelConfigId: number;
  /** System Prompt */
  systemPrompt?: string;
  /** 温度参数 */
  temperature?: number;
  /** 当前会话消息列表 */
  messages?: LlmPlaygroundMessageDTO[];
}
