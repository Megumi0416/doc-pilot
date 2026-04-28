import type { LlmModelConfigDetailVO } from './llmModelConfigDetailVO';

/**
 * 统一响应封装
 */
export interface RLlmModelConfigDetailVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: LlmModelConfigDetailVO;
}
